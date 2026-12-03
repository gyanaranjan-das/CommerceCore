import { Request, Response, NextFunction } from 'express';
import { AppError } from '../utils/app-error';

export function authorize(...requiredPermissions: string[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(new AppError('Authentication required', 401));
    }

    // Super Admin bypasses granular checks
    if (req.user.roles.includes('super-admin')) {
      return next();
    }

    const hasAll = requiredPermissions.every((perm) => req.user!.permissions.includes(perm));
    if (!hasAll) {
      return next(new AppError('You do not have permission to perform this action', 403));
    }

    next();
  };
}
