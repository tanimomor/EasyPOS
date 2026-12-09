import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { addPerson, bearer, makeGroups, makeProduct, openShop } from '../../items-helpers';
import { startTestApp } from '../../setup';

const t = startTestApp();
beforeEach(() => t.reset());
afterAll(() => t.close());

const post = (token: string, data: Record<string, unknown>) => request(t.app).post('/api/stock-audits').set(bearer(token)).send(data);
const get = (token: string, path = '') => request(t.app).get(`/api/stock-audits${path}`).set(bearer(token));

/** Gives the second item 5 pieces of stock by moving them in from the first. */
async function withStock(token: string) {
  const groups = await makeGroups(t.app, token);
  const a = await makeProduct(t.app, token, groups);
  const b = await makeProduct(t.app, token, groups, { code: 'I100002', name: 'Second Item' });
  await request(t.app).post('/api/transfers').set(bearer(token)).send({ fromProductId: a.id, toProductId: b.id, outQty: 5, outPrice: 50000, inQty: 5, inPrice: 50000 }).expect(201);
  return { a, b };
}

describe('stock audits', () => {
  it('needs a sign-in', async () => {
    await request(t.app).get('/api/stock-audits').expect(401);
  });

  it('reads the system stock itself and works out the difference', async () => {
    const { token, user } = await openShop(t.app);
    const { b } = await withStock(token);
    const row = (await post(token, { date: '2026-12-08', productId: b.id, physical: 4 }).expect(201)).body;
    expect(row).toMatchObject({ date: '2026-12-08', productId: b.id, itemCode: b.code, itemName: b.name, stock: 5, physical: 4, difference: -1, entry: user.name });
  });

  it('counting the same item again on the same day replaces the first count', async () => {
    const { token } = await openShop(t.app);
    const { b } = await withStock(token);
    const first = (await post(token, { date: '2026-12-08', productId: b.id, physical: 4 }).expect(201)).body;
    const second = (await post(token, { date: '2026-12-08', productId: b.id, physical: 5 }).expect(201)).body;
    expect(second.id).toBe(first.id);
    expect(second.difference).toBe(0);
    expect((await get(token).expect(200)).body.total).toBe(1);
  });

  it('counting it again on a different day adds a second line', async () => {
    const { token } = await openShop(t.app);
    const { b } = await withStock(token);
    await post(token, { date: '2026-12-08', productId: b.id, physical: 4 }).expect(201);
    await post(token, { date: '2026-12-09', productId: b.id, physical: 5 }).expect(201);
    expect((await get(token).expect(200)).body.total).toBe(2);
    expect((await get(token, '?date=2026-12-09').expect(200)).body.total).toBe(1);
  });

  it('changes the physical count and deletes a line', async () => {
    const { token } = await openShop(t.app);
    const { b } = await withStock(token);
    const row = (await post(token, { date: '2026-12-08', productId: b.id, physical: 4 }).expect(201)).body;
    const changed = (await request(t.app).patch(`/api/stock-audits/${row.id}`).set(bearer(token)).send({ physical: 3 }).expect(200)).body;
    expect(changed).toMatchObject({ physical: 3, stock: 5, difference: -2 });
    await request(t.app).delete(`/api/stock-audits/${row.id}`).set(bearer(token)).expect(204);
    expect((await get(token).expect(200)).body.total).toBe(0);
  });

  it('checks the body and a missing item', async () => {
    const { token } = await openShop(t.app);
    await post(token, { date: 'soon', productId: '00000000-0000-4000-8000-000000000000', physical: 1 }).expect(400);
    await post(token, { date: '2026-12-08', productId: '00000000-0000-4000-8000-000000000000', physical: 1 }).expect(404);
    await post(token, { date: '2026-12-08', productId: '00000000-0000-4000-8000-000000000000', physical: -1 }).expect(400);
  });

  it('keeps each shop to its own, and a cashier may read but not write', async () => {
    const { token, tenantId } = await openShop(t.app);
    const { b } = await withStock(token);
    await post(token, { date: '2026-12-08', productId: b.id, physical: 4 }).expect(201);
    const cashier = await addPerson(t.app, t.db, tenantId, 'cashier');
    await get(cashier).expect(200);
    await post(cashier, { date: '2026-12-08', productId: b.id, physical: 4 }).expect(403);
    const two = await openShop(t.app, { email: 'karim@example.com', shopCode: 'karim-store', shopName: 'Karim' });
    expect((await get(two.token).expect(200)).body.total).toBe(0);
  });
});
