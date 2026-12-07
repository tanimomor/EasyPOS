import type { Express } from 'express';
import request from 'supertest';
import { bearer, makeGroups, makeProduct, openShop } from './items-helpers';

export async function openTradingShop(app: Express) {
  const shop = await openShop(app);
  const groups = await makeGroups(app, shop.token);
  const polo = await makeProduct(app, shop.token, groups);
  const client = async (name: string, type: string, over: Record<string, unknown> = {}) =>
    (await request(app).post('/api/clients').set(bearer(shop.token)).send({ name, type, mobile: '01700000000', ...over }).expect(201)).body as { id: string; code: string };
  return { ...shop, groups, polo, client };
}

export const stockOf = async (app: Express, token: string, id: string) => (await request(app).get(`/api/products/${id}`).set(bearer(token)).expect(200)).body.stock as number;
export const balanceOf = async (app: Express, token: string, id: string) => (await request(app).get(`/api/clients/${id}`).set(bearer(token)).expect(200)).body.balance as number;
