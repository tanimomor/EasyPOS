import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { addPerson, bearer, openShop } from '../../items-helpers';
import { startTestApp } from '../../setup';

const t = startTestApp();
beforeEach(() => t.reset());
afterAll(() => t.close());

const month = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Dhaka' }).slice(0, 7).replace('-', '');
const client = async (token: string, over: Record<string, unknown> = {}) =>
  (await request(t.app).post('/api/clients').set(bearer(token)).send({ name: 'Kasem', type: 'customer', mobile: '01829352555', ...over }).expect(201)).body as { id: string; code: string };
const balance = async (token: string, id: string) => (await request(t.app).get(`/api/clients/${id}`).set(bearer(token)).expect(200)).body.balance as number;
const send = (token: string, path: 'client-payments' | 'client-receives', data: Record<string, unknown>) => request(t.app).post(`/api/${path}`).set(bearer(token)).send(data);
const get = (token: string, path: string) => request(t.app).get(`/api/${path}`).set(bearer(token));
const money = (id: string, over: Record<string, unknown> = {}) => ({ date: '2026-12-08', clientId: id, amount: 50000, ...over });

describe('client receive', () => {
  it('lowers what the customer owes, counting the discount, and numbers its own list', async () => {
    const { token } = await openShop(t.app);
    const c = await client(token, { openingBalance: 100000 });
    expect((await get(token, 'client-receives/next-invoice').expect(200)).body.invoiceNo).toBe(`CR-202612.1.1`);
    const a = (await send(token, 'client-receives', money(c.id, { discount: 5000, remarks: 'part' })).expect(201)).body;
    expect(a).toMatchObject({ invoiceNo: 'CR-202612.1.1', clientCode: c.code, clientName: 'Kasem', amount: 50000, discount: 5000, payMode: 'Cash' });
    expect(await balance(token, c.id)).toBe(45000);
    const b = (await send(token, 'client-receives', money(c.id, { payMode: 'bKash' })).expect(201)).body;
    expect(b.invoiceNo).toBe('CR-202612.2.1');
    expect(await balance(token, c.id)).toBe(-5000);
    const list = (await get(token, 'client-receives').expect(200)).body;
    expect(list.items.map((r: { invoiceNo: string }) => r.invoiceNo)).toEqual(['CR-202612.2.1', 'CR-202612.1.1']);
    void month;
  });

  it('is only for a customer', async () => {
    const { token } = await openShop(t.app);
    const s = await client(token, { type: 'supplier' });
    const res = await send(token, 'client-receives', money(s.id)).expect(400);
    expect(res.body.error.code).toBe('not_a_customer');
    expect(await balance(token, s.id)).toBe(0);
  });
});

describe('client payment', () => {
  it('moves the supplier balance toward what they owe us (an advance), and keeps its own numbering', async () => {
    const { token } = await openShop(t.app);
    const s = await client(token, { type: 'supplier' });
    const a = (await send(token, 'client-payments', money(s.id, { amount: 120000, discount: 10000 })).expect(201)).body;
    expect(a.invoiceNo).toBe('CP-202612.1.1');
    // What we owe a supplier is a negative balance; a payment raises it, so with nothing owed it becomes an advance.
    expect(await balance(token, s.id)).toBe(130000);
    const both = await client(token, { type: 'both', name: 'Both' });
    await send(token, 'client-receives', money(both.id)).expect(201);
    expect((await send(token, 'client-payments', money(both.id)).expect(201)).body.invoiceNo).toBe('CP-202612.2.1');
  });

  it('is only for a supplier', async () => {
    const { token } = await openShop(t.app);
    const c = await client(token);
    expect((await send(token, 'client-payments', money(c.id)).expect(400)).body.error.code).toBe('not_a_supplier');
  });
});

describe('both directions', () => {
  it('checks the body', async () => {
    const { token } = await openShop(t.app);
    const c = await client(token);
    for (const bad of [{ amount: 0 }, { amount: -5 }, { amount: 1.5 }, { date: 'soon' }, { clientId: 'nope' }, { payMode: 'Gold' }, { discount: -1 }]) {
      await send(token, 'client-receives', money(c.id, bad)).expect(400);
    }
    expect(await balance(token, c.id)).toBe(0);
    await send(token, 'client-receives', money('00000000-0000-4000-8000-000000000000')).expect(404);
  });

  it('filters the list by date and search', async () => {
    const { token } = await openShop(t.app);
    const a = await client(token);
    const b = await client(token, { name: 'Walton', mobile: '01711111111' });
    await send(token, 'client-receives', money(a.id, { date: '2026-12-01' })).expect(201);
    await send(token, 'client-receives', money(b.id, { date: '2026-12-09' })).expect(201);
    expect((await get(token, 'client-receives?from=2026-12-05').expect(200)).body.items.map((r: { clientName: string }) => r.clientName)).toEqual(['Walton']);
    expect((await get(token, 'client-receives?search=0171').expect(200)).body.total).toBe(1);
    expect((await get(token, 'client-receives?search=kasem&to=2026-12-02').expect(200)).body.total).toBe(1);
    expect((await get(token, 'client-payments').expect(200)).body.total).toBe(0);
  });

  it('keeps each shop to its own and needs the right to write', async () => {
    const one = await openShop(t.app);
    const c = await client(one.token);
    await send(one.token, 'client-receives', money(c.id)).expect(201);
    const two = await openShop(t.app, { email: 'karim@example.com', shopCode: 'karim-store', shopName: 'Karim' });
    expect((await get(two.token, 'client-receives').expect(200)).body.total).toBe(0);
    await send(two.token, 'client-receives', money(c.id)).expect(404);
    await request(t.app).get('/api/client-receives').expect(401);
    const cashier = await addPerson(t.app, t.db, one.tenantId, 'cashier');
    await get(cashier, 'client-receives').expect(200);
    await send(cashier, 'client-receives', money(c.id)).expect(201);
  });
});
