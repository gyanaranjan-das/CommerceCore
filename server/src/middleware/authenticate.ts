import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { UserStatus } from '@prisma/client';
import { env } from '../config/env';
import { prisma } from '../database/prisma';
import { AppError } from '../utils/app-error';

interface AccessTokenPayload {
  sub: string;
  email: string;
}

export async function authenticate(req: Request, _res: Response, next: NextFunction) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AppError('Authentication token is required', 401);
    }

    const token = authHeader.slice(7).trim();
    const decoded = jwt.verify(token, env.JWT_ACCESS_SECRET) as AccessTokenPayload;

    const user = await prisma.user.findUnique({
      where: { id: decoded.sub },
      include: {
        userRoles: {
          include: {
            role: {
              include: {
                rolePermissions: {
                  include: { permission: true },
                },
              },
            },
          },
        },
      },
    });

    if (!user || user.deletedAt) {
      throw new AppError('User account not found', 401);
    }

    if (user.status !== UserStatus.ACTIVE) {
      throw new AppError(`Account is ${user.status.toLowerCase()}`, 403);
    }

    const roles = user.userRoles.map((ur) => ur.role.slug);
    const permSet = new Set<string>();
    for (const ur of user.userRoles) {
      for (const rp of ur.role.rolePermissions) {
        permSet.add(rp.permission.slug);
      }
    }

    req.user = {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      roles,
      permissions: Array.from(permSet),
    };

    next();
  } catch (err) {
    if (err instanceof AppError) {
      return next(err);
    }
    return next(new AppError('Invalid or expired authentication token', 401));
  }
}
