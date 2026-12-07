import { ROLES, type Role } from '@easypos/shared';
import jwt from 'jsonwebtoken';

export interface AccessClaims {
  /** The user's id. */
  sub: string;
  /** The shop's id. */
  tid: string;
  role: Role;
}

export function signAccessToken(claims: AccessClaims, secret: string, ttlSeconds: number): string {
  return jwt.sign({ tid: claims.tid, role: claims.role }, secret, { subject: claims.sub, expiresIn: ttlSeconds, algorithm: 'HS256' });
}

/** Throws if the token is forged, expired or has claims we do not issue. */
export function verifyAccessToken(token: string, secret: string): AccessClaims {
  const payload = jwt.verify(token, secret, { algorithms: ['HS256'] });
  if (typeof payload === 'string' || !payload.sub || typeof payload.tid !== 'string' || !ROLES.includes(payload.role)) {
    throw new Error('Token claims are not valid');
  }
  return { sub: payload.sub, tid: payload.tid, role: payload.role as Role };
}
