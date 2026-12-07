import { can, type Permission } from '@easypos/shared';
import type { RequestHandler } from 'express';
import { ForbiddenError, UnauthorizedError } from '../lib/errors';

/** The server checks permissions; the screens only hide things. */
export const authorize =
  (permission: Permission): RequestHandler =>
  (req, _res, next) => {
    if (!req.auth) return next(new UnauthorizedError());
    if (!can(req.auth.role, permission)) return next(new ForbiddenError(`Missing permission ${permission}`));
    next();
  };
