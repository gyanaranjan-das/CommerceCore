import bcrypt from 'bcryptjs';
import { UserStatus } from '@prisma/client';
import { prisma } from '../../database/prisma';
import { AppError } from '../../utils/app-error';
import {
  generateRandomToken,
  hashToken,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from '../../services/token.service';
import { sendEmail } from '../../services/email.service';
import { recordAuditLog } from '../activity-logs/audit.service';

function extractRolesAndPerms(user: {
  userRoles: Array<{
    role: { slug: string; rolePermissions: Array<{ permission: { slug: string } }> };
  }>;
}) {
  const roles = user.userRoles.map((ur) => ur.role.slug);
  const permSet = new Set<string>();
  for (const ur of user.userRoles) {
    for (const rp of ur.role.rolePermissions) {
      permSet.add(rp.permission.slug);
    }
  }
  return { roles, permissions: Array.from(permSet) };
}

export async function registerUser(input: {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
}) {
  const existing = await prisma.user.findUnique({ where: { email: input.email } });
  if (existing) {
    throw new AppError('Email is already registered', 409);
  }

  const passwordHash = await bcrypt.hash(input.password, 10);
  const verificationToken = generateRandomToken();

  const user = await prisma.$transaction(async (tx) => {
    const created = await tx.user.create({
      data: {
        firstName: input.firstName,
        lastName: input.lastName,
        email: input.email,
        passwordHash,
        status: UserStatus.ACTIVE,
      },
    });

    const staffRole = await tx.role.findUnique({ where: { slug: 'staff' } });
    if (staffRole) {
      await tx.userRole.create({
        data: { userId: created.id, roleId: staffRole.id },
      });
    }

    await tx.emailVerificationToken.create({
      data: {
        userId: created.id,
        tokenHash: hashToken(verificationToken),
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      },
    });

    await recordAuditLog({
      userId: created.id,
      action: 'USER_REGISTERED',
      module: 'auth',
      entityType: 'User',
      entityId: created.id,
      newValues: { email: created.email },
    }, tx);

    return created;
  });

  await sendEmail({
    to: user.email,
    subject: 'Verify your CommerceCore email',
    html: `<p>Welcome ${user.firstName}! Your verification token is: <code>${verificationToken}</code></p>`,
  });

  const fullUser = await prisma.user.findUniqueOrThrow({
    where: { id: user.id },
    include: {
      userRoles: { include: { role: { include: { rolePermissions: { include: { permission: true } } } } } },
    },
  });

  const { roles, permissions } = extractRolesAndPerms(fullUser);
  const accessToken = signAccessToken(user.id, user.email);
  const refreshToken = signRefreshToken(user.id);

  await prisma.refreshToken.create({
    data: {
      userId: user.id,
      tokenHash: hashToken(refreshToken),
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    },
  });

  return {
    user: {
      id: user.id,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      status: user.status,
      roles,
      permissions,
    },
    accessToken,
    refreshToken,
  };
}

export async function loginUser(input: { email: string; password: string }) {
  const user = await prisma.user.findUnique({
    where: { email: input.email },
    include: {
      userRoles: { include: { role: { include: { rolePermissions: { include: { permission: true } } } } } },
    },
  });

  if (!user || user.deletedAt) {
    throw new AppError('Invalid email or password', 401);
  }

  if (user.status !== UserStatus.ACTIVE) {
    throw new AppError(`Account is ${user.status.toLowerCase()}`, 403);
  }

  const valid = await bcrypt.compare(input.password, user.passwordHash);
  if (!valid) {
    throw new AppError('Invalid email or password', 401);
  }

  const { roles, permissions } = extractRolesAndPerms(user);
  const accessToken = signAccessToken(user.id, user.email);
  const refreshToken = signRefreshToken(user.id);

  await prisma.$transaction([
    prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } }),
    prisma.refreshToken.create({
      data: {
        userId: user.id,
        tokenHash: hashToken(refreshToken),
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
    }),
  ]);

  return {
    user: {
      id: user.id,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      avatarUrl: user.avatarUrl,
      status: user.status,
      roles,
      permissions,
    },
    accessToken,
    refreshToken,
  };
}

export async function refreshSession(refreshToken: string) {
  let decoded: { sub: string };
  try {
    decoded = verifyRefreshToken(refreshToken);
  } catch {
    throw new AppError('Invalid or expired refresh token', 401);
  }

  const tokenHash = hashToken(refreshToken);
  const stored = await prisma.refreshToken.findFirst({
    where: {
      userId: decoded.sub,
      tokenHash,
      revokedAt: null,
      expiresAt: { gt: new Date() },
    },
  });

  if (!stored) {
    throw new AppError('Refresh token has been revoked or expired', 401);
  }

  const user = await prisma.user.findUnique({ where: { id: decoded.sub } });
  if (!user || user.deletedAt || user.status !== UserStatus.ACTIVE) {
    throw new AppError('User account is not active', 403);
  }

  const newAccessToken = signAccessToken(user.id, user.email);
  const newRefreshToken = signRefreshToken(user.id);

  await prisma.$transaction([
    prisma.refreshToken.update({ where: { id: stored.id }, data: { revokedAt: new Date() } }),
    prisma.refreshToken.create({
      data: {
        userId: user.id,
        tokenHash: hashToken(newRefreshToken),
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
    }),
  ]);

  return { accessToken: newAccessToken, refreshToken: newRefreshToken };
}

export async function logoutSession(refreshToken: string) {
  const tokenHash = hashToken(refreshToken);
  await prisma.refreshToken.updateMany({
    where: { tokenHash, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

export async function logoutAllSessions(userId: string) {
  await prisma.refreshToken.updateMany({
    where: { userId, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

export async function requestPasswordReset(email: string) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || user.deletedAt) {
    return; // Prevent user enumeration
  }

  const rawToken = generateRandomToken();
  await prisma.passwordResetToken.create({
    data: {
      userId: user.id,
      tokenHash: hashToken(rawToken),
      expiresAt: new Date(Date.now() + 60 * 60 * 1000),
    },
  });

  await sendEmail({
    to: user.email,
    subject: 'CommerceCore Password Reset',
    html: `<p>Use this token to reset your password (expires in 1 hour): <code>${rawToken}</code></p>`,
  });
}

export async function resetPassword(token: string, newPassword: string) {
  const tokenHash = hashToken(token);
  const record = await prisma.passwordResetToken.findFirst({
    where: { tokenHash, usedAt: null, expiresAt: { gt: new Date() } },
  });

  if (!record) {
    throw new AppError('Invalid or expired password reset token', 400);
  }

  const passwordHash = await bcrypt.hash(newPassword, 10);

  await prisma.$transaction([
    prisma.user.update({ where: { id: record.userId }, data: { passwordHash } }),
    prisma.passwordResetToken.update({ where: { id: record.id }, data: { usedAt: new Date() } }),
    prisma.refreshToken.updateMany({
      where: { userId: record.userId, revokedAt: null },
      data: { revokedAt: new Date() },
    }),
  ]);
}

export async function verifyEmail(token: string) {
  const tokenHash = hashToken(token);
  const record = await prisma.emailVerificationToken.findFirst({
    where: { tokenHash, verifiedAt: null, expiresAt: { gt: new Date() } },
  });

  if (!record) {
    throw new AppError('Invalid or expired verification token', 400);
  }

  await prisma.$transaction([
    prisma.user.update({ where: { id: record.userId }, data: { emailVerifiedAt: new Date() } }),
    prisma.emailVerificationToken.update({
      where: { id: record.id },
      data: { verifiedAt: new Date() },
    }),
  ]);
}
