import type { RequestHandler } from 'express';
import { UnauthorizedError } from '../lib/errors';
import { verifyAccessToken } from '../lib/jwt';

/**
 * Reads the bearer token and says who is signed in. Only the token is checked, to save a query on
 * every request; a blocked user is stopped when the short-lived token needs renewing.
 */
export const authenticate =
  (secret: string): RequestHandler =>
  (req, _res, next) => {
    const token = /^Bearer (\S+)$/.exec(req.headers.authorization ?? '')?.[1];
    if (!token) return next(new UnauthorizedError());
    try {
      const claims = verifyAccessToken(token, secret);
      req.auth = { userId: claims.sub, tenantId: claims.tid, role: claims.role };
      next();
    } catch {
      next(new UnauthorizedError('Invalid or expired token', 'invalid_token'));
    }
  };
