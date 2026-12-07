import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { addPerson, bearer, openShop } from '../../items-helpers';
import { startTestApp } from '../../setup';

const t = startTestApp();
beforeEach(() => t.reset());
afterAll(() => t.close());

const second = { email: 'karim@example.com', shopCode: 'karim-store', shopName: 'Karim' };
const month = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Dhaka' }).slice(0, 7).replace('-', '');
const body = (over: Record<string, unknown> = {}) => ({ name: 'Kasem', type: 'customer', mobile: '01829352555', ...over });
const post = (token: string, path: string, data: Record<string, unknown>) => request(t.app).post(`/api/clients${path}`).set(bearer(token)).send(data);
const get = (token: string, path: string) => request(t.app).get(`/api/clients${path}`).set(bearer(token));

describe('clients', () => {
  it('numbers each client and starts the balance at the opening balance', async () => {
    const { token, user } = await openShop(t.app);
    expect((await get(token, '/next-code').expect(200)).body.invoiceNo).toBe(`C-${month}.1.1`);
    const a = (await post(token, '', body({ openingBalance: 50000 })).expect(201)).body;
    expect(a).toMatchObject({ code: `C-${month}.1.1`, balance: 50000, entry: user.name });
    const b = (await post(token, '', body({ name: 'Walton', type: 'supplier', category: 'Retail' })).expect(201)).body;
    expect(b).toMatchObject({ code: `C-${month}.2.1`, category: '' });
    expect((await get(token, `/${a.id}`).expect(200)).body.balance).toBe(50000);
    expect((await get(token, '/stats').expect(200)).body).toEqual({ customers: 1, suppliers: 1 });
  });

  it('lists by kind, search, area and who owes', async () => {
    const { token } = await openShop(t.app);
    await post(token, '', body({ name: 'Kasem', district: 'Dhaka', openingBalance: 100 })).expect(201);
    await post(token, '', body({ name: 'Walton', type: 'supplier', mobile: '01700111222' })).expect(201);
    await post(token, '', body({ name: 'Moni', type: 'both', openingBalance: 900 })).expect(201);
    const names = async (q: string) => (await get(token, q).expect(200)).body.items.map((c: { name: string }) => c.name);
    expect(await names('?kind=customer')).toEqual(['Moni', 'Kasem']);
    expect(await names('?kind=supplier')).toEqual(['Moni', 'Walton']);
    expect(await names('?search=0170011')).toEqual(['Walton']);
    expect(await names('?district=Dhaka')).toEqual(['Kasem']);
    expect(await names('?sort=due')).toEqual(['Moni', 'Kasem']);
  });

  it('checks the fields', async () => {
    const { token } = await openShop(t.app);
    await post(token, '', body({ name: ' ' })).expect(400);
    await post(token, '', body({ mobile: 'abc' })).expect(400);
    await post(token, '', body({ openingBalance: -1 })).expect(400);
    await post(token, '', body({ roadId: '11111111-1111-4111-8111-111111111111' })).expect(400);
  });

  it('keeps the road list and will not delete a road in use', async () => {
    const { token } = await openShop(t.app);
    const road = (await post(token, '/roads', { name: 'Trunk Road' }).expect(201)).body;
    await post(token, '/roads', { name: 'trunk road' }).expect(409);
    await request(t.app).patch(`/api/clients/roads/${road.id}`).set(bearer(token)).send({ name: 'Grand Trunk Road' }).expect(200);
    await post(token, '', body({ roadId: road.id })).expect(201);
    await request(t.app).delete(`/api/clients/roads/${road.id}`).set(bearer(token)).expect(409);
    const spare = (await post(token, '/roads', { name: 'SMC' }).expect(201)).body;
    await request(t.app).delete(`/api/clients/roads/${spare.id}`).set(bearer(token)).expect(204);
  });

  it('issues a membership card to a customer, once per number', async () => {
    const { token } = await openShop(t.app);
    const customer = (await post(token, '', body()).expect(201)).body;
    const supplier = (await post(token, '', body({ type: 'supplier' })).expect(201)).body;
    const cardNo = (await get(token, '/cards/next-no').expect(200)).body.invoiceNo;
    const card = { cardNo, date: '2026-12-07', clientId: customer.id, discount: 10 };
    await post(token, '/cards', { ...card, discount: 101 }).expect(400);
    await post(token, '/cards', { ...card, expires: '2026-01-01' }).expect(400);
    await post(token, '/cards', { ...card, clientId: supplier.id }).expect(400);
    await post(token, '/cards', card).expect(201);
    await post(token, '/cards', card).expect(409);
    expect((await get(token, '/cards/next-no').expect(200)).body.invoiceNo).not.toBe(cardNo);
  });

  it("hides another shop's clients", async () => {
    const a = await openShop(t.app);
    const client = (await post(a.token, '', body()).expect(201)).body;
    const b = await openShop(t.app, second);
    await get(b.token, `/${client.id}`).expect(404);
    expect((await get(b.token, '').expect(200)).body.total).toBe(0);
  });

  it('lets a cashier add a customer', async () => {
    const { tenantId } = await openShop(t.app);
    const cashier = await addPerson(t.app, t.db, tenantId, 'cashier');
    await post(cashier, '', body()).expect(201);
  });
});
