import { createHash, randomBytes } from 'node:crypto';

/** A long random string for a refresh token. Only its hash is kept in the database. */
export const newRefreshToken = () => randomBytes(48).toString('base64url');

export const sha256 = (value: string) => createHash('sha256').update(value).digest('hex');
