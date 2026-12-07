import type { Role } from '@easypos/shared';
import type { Request, Response } from 'express';
import { describe, expect, it } from 'vitest';
import { ForbiddenError, UnauthorizedError } from '../../../src/lib/errors';
import { authorize } from '../../../src/middleware/authorize';

const run = (role: Role | null, permission: Parameters<typeof authorize>[0]) => {
  const req = { auth: role ? { userId: 'u', tenantId: 't', role } : undefined } as Request;
  let error: unknown;
  authorize(permission)(req, {} as Response, (err?: unknown) => (error = err));
  return error;
};

describe('authorize', () => {
  it('lets a role do what it holds', () => {
    expect(run('cashier', 'sale.create')).toBeUndefined();
    expect(run('owner', 'user.manage')).toBeUndefined();
  });

  it('stops a role from what it does not hold', () => {
    expect(run('cashier', 'product.write')).toBeInstanceOf(ForbiddenError);
    expect(run('manager', 'user.manage')).toBeInstanceOf(ForbiddenError);
  });

  it('asks for sign-in when nobody is signed in', () => {
    expect(run(null, 'sale.create')).toBeInstanceOf(UnauthorizedError);
  });
});
