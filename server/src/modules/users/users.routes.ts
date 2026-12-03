import { Router } from 'express';
import { UserStatus } from '@prisma/client';
import { z } from 'zod';
import { authenticate } from '../../middleware/authenticate';
import { authorize } from '../../middleware/authorize';
import { validate } from '../../middleware/validate';
import { PERMISSIONS } from '../../constants/permissions';
import { prisma } from '../../database/prisma';
import { AppError } from '../../utils/app-error';
import { buildPagination, sendSuccess } from '../../utils/api-response';
import { recordAuditLog } from '../activity-logs/audit.service';

const router = Router();
router.use(authenticate);

const updateUserSchema = z.object({
  firstName: z.string().trim().min(1).max(100).optional(),
  lastName: z.string().trim().min(1).max(100).optional(),
  avatarUrl: z.string().url().nullable().optional(),
  phone: z.string().max(20).optional(),
  designation: z.string().max(100).optional(),
  department: z.string().max(100).optional(),
});

const statusSchema = z.object({
  status: z.nativeEnum(UserStatus),
});

const assignRolesSchema = z.object({
  roleIds: z.array(z.string().uuid()).min(1),
});

router.get('/', authorize(PERMISSIONS.USERS_READ), async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const status = typeof req.query.status === 'string' ? (req.query.status as UserStatus) : undefined;

    const where = {
      deletedAt: null,
      ...(status ? { status } : {}),
      ...(search
        ? {
            OR: [
              { firstName: { contains: search, mode: 'insensitive' as const } },
              { lastName: { contains: search, mode: 'insensitive' as const } },
              { email: { contains: search, mode: 'insensitive' as const } },
            ],
          }
        : {}),
    };

    const [total, users] = await Promise.all([
      prisma.user.count({ where }),
      prisma.user.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
          avatarUrl: true,
          status: true,
          lastLoginAt: true,
          createdAt: true,
          profile: true,
          userRoles: { include: { role: { select: { id: true, name: true, slug: true } } } },
        },
      }),
    ]);

    return sendSuccess(res, users, 'Users retrieved successfully', 200, buildPagination(page, limit, total));
  } catch (err) {
    next(err);
  }
});

router.get('/:id', authorize(PERMISSIONS.USERS_READ), async (req, res, next) => {
  try {
    const user = await prisma.user.findFirst({
      where: { id: String(req.params.id), deletedAt: null },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        avatarUrl: true,
        status: true,
        emailVerifiedAt: true,
        lastLoginAt: true,
        createdAt: true,
        profile: true,
        userRoles: { include: { role: true } },
      },
    });
    if (!user) throw new AppError('User not found', 404);
    return sendSuccess(res, user, 'User retrieved successfully');
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', authorize(PERMISSIONS.USERS_UPDATE), validate({ body: updateUserSchema }), async (req, res, next) => {
  try {
    const id = String(req.params.id);
    const existing = await prisma.user.findFirst({ where: { id, deletedAt: null } });
    if (!existing) throw new AppError('User not found', 404);

    const { firstName, lastName, avatarUrl, phone, designation, department } = req.body;
    const updated = await prisma.$transaction(async (tx) => {
      const u = await tx.user.update({
        where: { id },
        data: { firstName, lastName, avatarUrl },
        select: { id: true, firstName: true, lastName: true, email: true, avatarUrl: true, status: true },
      });

      if (phone !== undefined || designation !== undefined || department !== undefined) {
        await tx.userProfile.upsert({
          where: { userId: id },
          update: { phone, designation, department },
          create: { userId: id, phone, designation, department },
        });
      }

      await recordAuditLog({
        userId: req.user!.id,
        action: 'USER_UPDATED',
        module: 'users',
        entityType: 'User',
        entityId: id,
        oldValues: { firstName: existing.firstName, lastName: existing.lastName },
        newValues: { firstName: u.firstName, lastName: u.lastName },
      }, tx);

      return u;
    });

    return sendSuccess(res, updated, 'User updated successfully');
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/status', authorize(PERMISSIONS.USERS_UPDATE), validate({ body: statusSchema }), async (req, res, next) => {
  try {
    const id = String(req.params.id);
    if (id === req.user!.id && req.body.status !== UserStatus.ACTIVE) {
      throw new AppError('You cannot deactivate or suspend your own account', 400);
    }

    const existing = await prisma.user.findFirst({
      where: { id, deletedAt: null },
      include: { userRoles: { include: { role: true } } },
    });
    if (!existing) throw new AppError('User not found', 404);

    const isSuperAdmin = existing.userRoles.some((ur) => ur.role.slug === 'super-admin');
    if (isSuperAdmin && req.body.status !== UserStatus.ACTIVE) {
      const activeSuperAdmins = await prisma.userRole.count({
        where: {
          role: { slug: 'super-admin' },
          user: { status: UserStatus.ACTIVE, deletedAt: null },
        },
      });
      if (activeSuperAdmins <= 1) {
        throw new AppError('Cannot deactivate the last active Super Admin', 409);
      }
    }

    const updated = await prisma.$transaction(async (tx) => {
      const u = await tx.user.update({
        where: { id },
        data: { status: req.body.status },
        select: { id: true, email: true, status: true },
      });
      await recordAuditLog({
        userId: req.user!.id,
        action: 'USER_STATUS_CHANGED',
        module: 'users',
        entityType: 'User',
        entityId: id,
        oldValues: { status: existing.status },
        newValues: { status: u.status },
      }, tx);
      return u;
    });

    return sendSuccess(res, updated, 'User status updated');
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/roles', authorize(PERMISSIONS.ROLES_MANAGE), validate({ body: assignRolesSchema }), async (req, res, next) => {
  try {
    const id = String(req.params.id);
    if (id === req.user!.id) {
      throw new AppError('Users cannot modify their own roles', 403);
    }

    const existing = await prisma.user.findFirst({ where: { id, deletedAt: null } });
    if (!existing) throw new AppError('User not found', 404);

    await prisma.$transaction(async (tx) => {
      await tx.userRole.deleteMany({ where: { userId: id } });
      await tx.userRole.createMany({
        data: req.body.roleIds.map((roleId: string) => ({
          userId: id,
          roleId,
          assignedBy: req.user!.id,
        })),
      });
      await recordAuditLog({
        userId: req.user!.id,
        action: 'USER_ROLES_UPDATED',
        module: 'users',
        entityType: 'User',
        entityId: id,
        newValues: { roleIds: req.body.roleIds },
      }, tx);
    });

    return sendSuccess(res, null, 'User roles updated');
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', authorize(PERMISSIONS.USERS_DELETE), async (req, res, next) => {
  try {
    const id = String(req.params.id);
    if (id === req.user!.id) {
      throw new AppError('You cannot archive your own account', 400);
    }

    const existing = await prisma.user.findFirst({
      where: { id, deletedAt: null },
      include: { userRoles: { include: { role: true } } },
    });
    if (!existing) throw new AppError('User not found', 404);

    const isSuperAdmin = existing.userRoles.some((ur) => ur.role.slug === 'super-admin');
    if (isSuperAdmin) {
      const activeSuperAdmins = await prisma.userRole.count({
        where: {
          role: { slug: 'super-admin' },
          user: { status: UserStatus.ACTIVE, deletedAt: null },
        },
      });
      if (activeSuperAdmins <= 1) {
        throw new AppError('Cannot archive the last active Super Admin', 409);
      }
    }

    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id },
        data: { status: UserStatus.INACTIVE, deletedAt: new Date() },
      });
      await recordAuditLog({
        userId: req.user!.id,
        action: 'USER_ARCHIVED',
        module: 'users',
        entityType: 'User',
        entityId: id,
      }, tx);
    });

    return sendSuccess(res, null, 'User archived successfully');
  } catch (err) {
    next(err);
  }
});

export default router;
