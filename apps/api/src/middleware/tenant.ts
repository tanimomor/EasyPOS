import type { RequestHandler } from 'express';
import { UnauthorizedError } from '../lib/errors';

/** Puts the shop on the request. Every route of a shop goes through this after `authenticate`. */
export const tenant: RequestHandler = (req, _res, next) => {
  if (!req.auth) return next(new UnauthorizedError());
  req.tenantId = req.auth.tenantId;
  next();
};
