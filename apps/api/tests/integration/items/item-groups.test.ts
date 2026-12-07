import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { addPerson, bearer, makeGroups, makeProduct, openShop } from '../../items-helpers';
import { startTestApp } from '../../setup';

const t = startTestApp();
beforeEach(() => t.reset());
afterAll(() => t.close());

const create = (token: string, body: Record<string, unknown>) => request(t.app).post('/api/item-groups').set(bearer(token)).send(body);

describe('item groups (category, department, company, unit)', () => {
  it('needs a sign-in', async () => {
    await request(t.app).get('/api/item-groups').expect(401);
  });

  it('adds a name and lists it, newest first, and can filter by kind', async () => {
    const { token } = await openShop(t.app);
    await create(token, { kind: 'category', name: 'Perfume' }).expect(201);
    await create(token, { kind: 'category', name: 'Shirt' }).expect(201);
    await create(token, { kind: 'unit', name: 'Pcs' }).expect(201);
    const all = await request(t.app).get('/api/item-groups').set(bearer(token)).expect(200);
    expect(all.body).toHaveLength(3);
    const categories = await request(t.app).get('/api/item-groups?kind=category').set(bearer(token)).expect(200);
    expect(categories.body.map((g: { name: string }) => g.name)).toEqual(['Shirt', 'Perfume']);
    expect(categories.body[0]).toMatchObject({ kind: 'category', name: 'Shirt' });
  });

  it('keeps a name once per list whatever its letter case, but the same name may be in another list', async () => {
    const { token } = await openShop(t.app);
    await create(token, { kind: 'category', name: 'Food' }).expect(201);
    const dup = await create(token, { kind: 'category', name: ' food ' }).expect(409);
    expect(dup.body.error.code).toBe('name_taken');
    await create(token, { kind: 'department', name: 'Food' }).expect(201);
  });

  it('checks the body', async () => {
    const { token } = await openShop(t.app);
    await create(token, { kind: 'category', name: '   ' }).expect(400);
    await create(token, { kind: 'shelf', name: 'X' }).expect(400);
    await request(t.app).get('/api/item-groups?kind=shelf').set(bearer(token)).expect(400);
  });

  it('renames, and refuses a name that another entry has', async () => {
    const { token } = await openShop(t.app);
    const a = (await create(token, { kind: 'company', name: 'Apple' }).expect(201)).body;
    await create(token, { kind: 'company', name: 'Walton' }).expect(201);
    const ok = await request(t.app).patch(`/api/item-groups/${a.id}`).set(bearer(token)).send({ name: 'Apple Inc' }).expect(200);
    expect(ok.body.name).toBe('Apple Inc');
    await request(t.app).patch(`/api/item-groups/${a.id}`).set(bearer(token)).send({ name: 'WALTON' }).expect(409);
    // Renaming to its own name in another case is fine.
    await request(t.app).patch(`/api/item-groups/${a.id}`).set(bearer(token)).send({ name: 'apple inc' }).expect(200);
    await request(t.app).patch('/api/item-groups/not-an-id').set(bearer(token)).send({ name: 'X' }).expect(400);
  });

  it('a rename shows on every item that uses it, because items keep the id', async () => {
    const { token } = await openShop(t.app);
    const groups = await makeGroups(t.app, token);
    const item = await makeProduct(t.app, token, groups);
    await request(t.app).patch(`/api/item-groups/${groups.categoryId}`).set(bearer(token)).send({ name: 'Fragrance' }).expect(200);
    const got = await request(t.app).get(`/api/products/${item.id}`).set(bearer(token)).expect(200);
    expect(got.body.categoryId).toBe(groups.categoryId);
    const list = await request(t.app).get('/api/item-groups?kind=category').set(bearer(token));
    expect(list.body[0].name).toBe('Fragrance');
  });

  it('deletes an unused entry but not one that an item uses', async () => {
    const { token } = await openShop(t.app);
    const groups = await makeGroups(t.app, token);
    await makeProduct(t.app, token, groups);
    const blocked = await request(t.app).delete(`/api/item-groups/${groups.unitId}`).set(bearer(token)).expect(409);
    expect(blocked.body.error.code).toBe('in_use');
    const spare = (await create(token, { kind: 'unit', name: 'Dozen' }).expect(201)).body;
    await request(t.app).delete(`/api/item-groups/${spare.id}`).set(bearer(token)).expect(204);
    await request(t.app).delete(`/api/item-groups/${spare.id}`).set(bearer(token)).expect(404);
  });

  it("never shows or touches another shop's entries", async () => {
    const a = await openShop(t.app);
    const b = await openShop(t.app, { shopCode: 'karim-store', email: 'karim@example.com', shopName: 'Karim' });
    const mine = (await create(a.token, { kind: 'category', name: 'Mine' }).expect(201)).body;
    expect((await request(t.app).get('/api/item-groups').set(bearer(b.token)).expect(200)).body).toEqual([]);
    await request(t.app).patch(`/api/item-groups/${mine.id}`).set(bearer(b.token)).send({ name: 'Stolen' }).expect(404);
    await request(t.app).delete(`/api/item-groups/${mine.id}`).set(bearer(b.token)).expect(404);
    // The same name is free in the other shop.
    await create(b.token, { kind: 'category', name: 'Mine' }).expect(201);
  });

  it('a cashier may read the lists but not change them', async () => {
    const owner = await openShop(t.app);
    const cashier = await addPerson(t.app, t.db, owner.tenantId, 'cashier');
    await request(t.app).get('/api/item-groups').set(bearer(cashier)).expect(200);
    await create(cashier, { kind: 'category', name: 'X' }).expect(403);
  });
});
