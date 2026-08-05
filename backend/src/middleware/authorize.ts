import { NextFunction, Request, Response } from 'express';
import { PERMISSIONS } from '../constants/permissions';
import { ApiError } from '../utils/ApiError';

export function requirePermission(permission: string) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(ApiError.unauthorized('Authentication required'));
      return;
    }

    const hasPermission =
      req.user.permissions.includes(PERMISSIONS.WILDCARD) ||
      req.user.permissions.includes(permission);

    if (!hasPermission) {
      next(ApiError.forbidden('You do not have permission to perform this action'));
      return;
    }

    next();
  };
}

export function requireRole(...roleNames: string[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(ApiError.unauthorized('Authentication required'));
      return;
    }

    if (!roleNames.includes(req.user.roleName)) {
      next(ApiError.forbidden('You do not have permission to perform this action'));
      return;
    }

    next();
  };
}
