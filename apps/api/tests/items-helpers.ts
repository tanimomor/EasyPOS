import type { ItemGroupKind, Role } from '@easypos/shared';
import type { Express } from 'express';
import request from 'supertest';
import type { Database } from '../src/db/client';
import { hashPassword } from '../src/lib/password';
import { users } from '../src/modules/users/user.schema';
import { registerShop } from './setup';

export const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });

/** Opens a shop and returns what a test needs to act as its owner. */
export async function openShop(app: Express, overrides: Parameters<typeof registerShop>[1] = {}) {
  const res = await registerShop(app, overrides).expect(201);
  return { token: res.body.accessToken as string, tenantId: res.body.tenant.id as string, user: res.body.user as { id: string; name: string } };
}

/** A second person in the shop, with a lower role. */
export async function addPerson(app: Express, db: Database, tenantId: string, role: Role, shopCode = 'rahim-store') {
  const email = `${role}@example.com`;
  await db.insert(users).values({ tenantId, name: role, email, passwordHash: await hashPassword('a-long-test-password'), role });
  const res = await request(app).post('/api/auth/login').send({ shopCode, email, password: 'a-long-test-password' }).expect(200);
  return res.body.accessToken as string;
}

export const makeGroup = async (app: Express, token: string, kind: ItemGroupKind, name: string) =>
  (await request(app).post('/api/item-groups').set(bearer(token)).send({ kind, name }).expect(201)).body.id as string;

export interface Groups {
  categoryId: string;
  departmentId: string;
  companyId: string;
  unitId: string;
}

export async function makeGroups(app: Express, token: string, suffix = ''): Promise<Groups> {
  return {
    categoryId: await makeGroup(app, token, 'category', `Perfume${suffix}`),
    departmentId: await makeGroup(app, token, 'department', `Cosmetics${suffix}`),
    companyId: await makeGroup(app, token, 'company', `Apple${suffix}`),
    unitId: await makeGroup(app, token, 'unit', `Pcs${suffix}`),
  };
}

export const productBody = (groups: Groups, overrides: Record<string, unknown> = {}) => ({
  code: 'I100001',
  name: 'T Shirt Polo',
  purchasePrice: 59000,
  salesPrice: 125000,
  wholesalePrice: 92000,
  ...groups,
  ...overrides,
});

export const makeProduct = async (app: Express, token: string, groups: Groups, overrides: Record<string, unknown> = {}) =>
  (await request(app).post('/api/products').set(bearer(token)).send(productBody(groups, overrides)).expect(201)).body as { id: string; code: string; name: string; salesPrice: number; stock: number };
