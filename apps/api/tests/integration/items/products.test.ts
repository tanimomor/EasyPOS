import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { addPerson, bearer, makeGroup, makeGroups, makeProduct, openShop, productBody } from '../../items-helpers';
import { startTestApp } from '../../setup';

const t = startTestApp();
beforeEach(() => t.reset());
afterAll(() => t.close());

const post = (token: string, body: Record<string, unknown>) => request(t.app).post('/api/products').set(bearer(token)).send(body);
const get = (token: string, url: string) => request(t.app).get(url).set(bearer(token));
const second = { email: 'karim@example.com', shopCode: 'karim-store', shopName: 'Karim' };

describe('creating an item', () => {
  it('saves it with its prices in poisha, stock 0 and who entered it', async () => {
    const { token, user } = await openShop(t.app);
    const groups = await makeGroups(t.app, token);
    const res = await post(token, productBody(groups, { description: 'Blue', warranty: true })).expect(201);
    expect(res.body).toMatchObject({ code: 'I100001', name: 'T Shirt Polo', purchasePrice: 59000, salesPrice: 125000, wholesalePrice: 92000, stock: 0, entry: user.name, active: true, warranty: true, imei: false });
    expect(res.body).not.toHaveProperty('tenantId');
  });

  it('refuses a code that is taken, whatever its letter case, but another shop may use it', async () => {
    const a = await openShop(t.app);
    const groupsA = await makeGroups(t.app, a.token);
    await post(a.token, productBody(groupsA, { code: 'ABC-1' })).expect(201);
    const dup = await post(a.token, productBody(groupsA, { code: 'abc-1' })).expect(409);
    expect(dup.body.error.code).toBe('code_taken');
    const b = await openShop(t.app, second);
    const groupsB = await makeGroups(t.app, b.token);
    await post(b.token, productBody(groupsB, { code: 'ABC-1' })).expect(201);
  });

  it('checks the fields and says which one', async () => {
    const { token } = await openShop(t.app);
    const groups = await makeGroups(t.app, token);
    const noName = await post(token, productBody(groups, { name: ' ' })).expect(400);
    expect(noName.body.error.details[0].path).toBe('name');
    await post(token, productBody(groups, { salesPrice: 12.5 })).expect(400);
    await post(token, productBody(groups, { salesPrice: -1 })).expect(400);
    await post(token, productBody(groups, { code: '' })).expect(400);
    await post(token, { ...productBody(groups), categoryId: 'nope' }).expect(400);
  });

  it('refuses a group that does not exist, is of another kind, or belongs to another shop', async () => {
    const a = await openShop(t.app);
    const groups = await makeGroups(t.app, a.token);
    await post(a.token, productBody(groups, { categoryId: groups.unitId })).expect(400);
    await post(a.token, productBody(groups, { categoryId: '11111111-1111-4111-8111-111111111111' })).expect(400);
    const b = await openShop(t.app, second);
    const theirs = await makeGroups(t.app, b.token);
    const res = await post(a.token, productBody({ ...groups, categoryId: theirs.categoryId })).expect(400);
    expect(res.body.error.code).toBe('invalid_reference');
  });

  it('a cashier cannot add an item but can read the list', async () => {
    const owner = await openShop(t.app);
    const groups = await makeGroups(t.app, owner.token);
    const cashier = await addPerson(t.app, t.db, owner.tenantId, 'cashier');
    await post(cashier, productBody(groups)).expect(403);
    await get(cashier, '/api/products').expect(200);
  });
});

describe('the item list', () => {
  const seed = async () => {
    const { token, tenantId } = await openShop(t.app);
    const base = await makeGroups(t.app, token);
    const foodCategory = await makeGroup(t.app, token, 'category', 'Food');
    const walton = await makeGroup(t.app, token, 'company', 'Walton');
    await makeProduct(t.app, token, base, { code: 'A1', name: 'Wild Stone Spray' });
    await makeProduct(t.app, token, base, { code: 'B2', name: 'Cake', categoryId: foodCategory, active: false });
    await makeProduct(t.app, token, base, { code: 'C3', name: 'LED Light', companyId: walton, imei: true });
    await makeProduct(t.app, token, base, { code: 'D4', name: '100% Cotton' });
    return { token, tenantId };
  };
  const codesOf = (res: request.Response) => res.body.items.map((i: { code: string }) => i.code);

  it('is newest first and pages with a total', async () => {
    const { token } = await seed();
    const page1 = await get(token, '/api/products?limit=3').expect(200);
    expect(codesOf(page1)).toEqual(['D4', 'C3', 'B2']);
    expect(page1.body).toMatchObject({ total: 4, page: 1, limit: 3, pages: 2 });
    expect(codesOf(await get(token, '/api/products?limit=3&page=2').expect(200))).toEqual(['A1']);
  });

  it('searches the name, the code, the category name and the company name', async () => {
    const { token } = await seed();
    const codes = async (q: string) => codesOf(await get(token, `/api/products?search=${encodeURIComponent(q)}`).expect(200)).sort();
    expect(await codes('wild')).toEqual(['A1']);
    expect(await codes('c3')).toEqual(['C3']);
    expect(await codes('food')).toEqual(['B2']);
    expect(await codes('walton')).toEqual(['C3']);
    expect(await codes('nothing like this')).toEqual([]);
  });

  it('a % typed in the search means itself', async () => {
    const { token } = await seed();
    expect(codesOf(await get(token, `/api/products?search=${encodeURIComponent('100%')}`).expect(200))).toEqual(['D4']);
    expect((await get(token, `/api/products?search=${encodeURIComponent('%')}`).expect(200)).body.total).toBe(1);
  });

  it('filters by the yes/no flags, all of them together', async () => {
    const { token } = await seed();
    expect((await get(token, '/api/products?flags=active').expect(200)).body.total).toBe(3);
    expect(codesOf(await get(token, '/api/products?flags=active,imei').expect(200))).toEqual(['C3']);
    await get(token, '/api/products?flags=banana').expect(400);
  });

  it('finds an item by its code, whatever the letter case, and says 404 for a missing one', async () => {
    const { token } = await seed();
    expect((await get(token, '/api/products/by-code/a1').expect(200)).body.name).toBe('Wild Stone Spray');
    await get(token, '/api/products/by-code/ZZZ').expect(404);
  });

  it("never shows another shop's items", async () => {
    const { token } = await seed();
    const b = await openShop(t.app, second);
    expect((await get(b.token, '/api/products').expect(200)).body.total).toBe(0);
    const mine = (await get(token, '/api/products?limit=1').expect(200)).body.items[0];
    await get(b.token, `/api/products/${mine.id}`).expect(404);
    await get(b.token, '/api/products/by-code/A1').expect(404);
  });
});

describe('the next code', () => {
  it('starts at I100001 and goes on after the biggest generated code, ignoring other codes', async () => {
    const { token } = await openShop(t.app);
    const groups = await makeGroups(t.app, token);
    expect((await get(token, '/api/products/next-code').expect(200)).body.code).toBe('I100001');
    await makeProduct(t.app, token, groups, { code: '8904006307359' });
    expect((await get(token, '/api/products/next-code').expect(200)).body.code).toBe('I100001');
    await makeProduct(t.app, token, groups, { code: 'I100001' });
    await makeProduct(t.app, token, groups, { code: 'I100007' });
    expect((await get(token, '/api/products/next-code').expect(200)).body.code).toBe('I100008');
  });
});

describe('changing an item', () => {
  it('updates the details and keeps the code and the stock', async () => {
    const { token } = await openShop(t.app);
    const groups = await makeGroups(t.app, token);
    const item = await makeProduct(t.app, token, groups);
    const res = await request(t.app)
      .patch(`/api/products/${item.id}`)
      .set(bearer(token))
      .send({ ...productBody(groups, { name: 'T Shirt Polo Blue', salesPrice: 130000, active: false }), code: 'HACK' })
      .expect(200);
    expect(res.body).toMatchObject({ name: 'T Shirt Polo Blue', salesPrice: 130000, active: false, code: 'I100001' });
  });

  it('refuses a blank name and a group that is not there, and 404s for an unknown item', async () => {
    const { token } = await openShop(t.app);
    const groups = await makeGroups(t.app, token);
    const item = await makeProduct(t.app, token, groups);
    const { code: _code, ...fields } = productBody(groups);
    await request(t.app).patch(`/api/products/${item.id}`).set(bearer(token)).send({ ...fields, name: '' }).expect(400);
    await request(t.app).patch(`/api/products/${item.id}`).set(bearer(token)).send({ ...fields, unitId: groups.categoryId }).expect(400);
    await request(t.app).patch('/api/products/11111111-1111-4111-8111-111111111111').set(bearer(token)).send(fields).expect(404);
  });
});

describe('item barcode change', () => {
  it('changes the code and keeps a line of history, remembering the first code', async () => {
    const { token, user } = await openShop(t.app);
    const groups = await makeGroups(t.app, token);
    const item = await makeProduct(t.app, token, groups, { code: 'OLD-1' });
    const first = await request(t.app).post(`/api/products/${item.id}/change-code`).set(bearer(token)).send({ newCode: 'NEW-1' }).expect(201);
    expect(first.body).toMatchObject({ itemName: 'T Shirt Polo', firstCode: 'OLD-1', previousCode: 'OLD-1', newCode: 'NEW-1', entryBy: user.name, branch: 'Rahim Electronics' });
    const next = await request(t.app).post(`/api/products/${item.id}/change-code`).set(bearer(token)).send({ newCode: 'NEW-2' }).expect(201);
    expect(next.body).toMatchObject({ firstCode: 'OLD-1', previousCode: 'NEW-1', newCode: 'NEW-2' });
    expect((await get(token, `/api/products/${item.id}`).expect(200)).body.code).toBe('NEW-2');
    await get(token, '/api/products/by-code/OLD-1').expect(404);
    const history = await get(token, '/api/products/barcode-changes').expect(200);
    expect(history.body.total).toBe(2);
    expect(history.body.items[0].newCode).toBe('NEW-2');
    expect((await get(token, '/api/products/barcode-changes?search=new-1').expect(200)).body.total).toBe(2);
  });

  it('refuses the same code and a code another item has, and writes no history then', async () => {
    const { token } = await openShop(t.app);
    const groups = await makeGroups(t.app, token);
    const a = await makeProduct(t.app, token, groups, { code: 'A' });
    await makeProduct(t.app, token, groups, { code: 'B' });
    await request(t.app).post(`/api/products/${a.id}/change-code`).set(bearer(token)).send({ newCode: 'a' }).expect(409);
    const dup = await request(t.app).post(`/api/products/${a.id}/change-code`).set(bearer(token)).send({ newCode: 'b' }).expect(409);
    expect(dup.body.error.code).toBe('code_taken');
    expect((await get(token, '/api/products/barcode-changes').expect(200)).body.total).toBe(0);
    await request(t.app).post(`/api/products/${a.id}/change-code`).set(bearer(token)).send({ newCode: ' ' }).expect(400);
  });
});

describe('stats and low stock', () => {
  it('counts the items and the categories', async () => {
    const { token } = await openShop(t.app);
    const groups = await makeGroups(t.app, token);
    await makeProduct(t.app, token, groups, { code: 'A' });
    await makeProduct(t.app, token, groups, { code: 'B' });
    expect((await get(token, '/api/products/stats').expect(200)).body).toEqual({ products: 2, categories: 1 });
  });

  it('can be listed least stock first, which is how the dashboard finds low stock', async () => {
    const { token } = await openShop(t.app);
    const groups = await makeGroups(t.app, token);
    const a = await makeProduct(t.app, token, groups, { code: 'A' });
    const b = await makeProduct(t.app, token, groups, { code: 'B' });
    await makeProduct(t.app, token, groups, { code: 'C' });
    await request(t.app).post('/api/transfers').set(bearer(token)).send({ fromProductId: a.id, toProductId: b.id, outQty: 5, outPrice: 100, inQty: 10, inPrice: 50 }).expect(201);
    const res = await get(token, '/api/products?sort=stock&limit=3').expect(200);
    expect(res.body.items.map((i: { code: string; stock: number }) => [i.code, i.stock])).toEqual([['A', -5], ['C', 0], ['B', 10]]);
  });
});
