import { describe, expect, it } from 'vitest';
import { signAccessToken, verifyAccessToken } from '../../../src/lib/jwt';

const secret = 'a-secret-that-is-at-least-32-characters-long';

describe('access tokens', () => {
  it('carries who, which shop and which role', () => {
    const token = signAccessToken({ sub: 'u1', tid: 't1', role: 'cashier' }, secret, 60);
    expect(verifyAccessToken(token, secret)).toEqual({ sub: 'u1', tid: 't1', role: 'cashier' });
  });

  it('refuses a token signed with another secret', () => {
    const token = signAccessToken({ sub: 'u1', tid: 't1', role: 'owner' }, 'another-secret-another-secret-another-1', 60);
    expect(() => verifyAccessToken(token, secret)).toThrow();
  });

  it('refuses an expired token', async () => {
    const token = signAccessToken({ sub: 'u1', tid: 't1', role: 'owner' }, secret, 1);
    await new Promise((r) => setTimeout(r, 1500));
    expect(() => verifyAccessToken(token, secret)).toThrow(/expired/);
  });
});
