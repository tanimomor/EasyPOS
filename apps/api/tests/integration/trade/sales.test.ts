import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { addPerson, bearer, openShop } from '../../items-helpers';
import { startTestApp } from '../../setup';
import { balanceOf, openTradingShop, stockOf } from '../../trade-helpers';

const t = startTestApp();
beforeEach(() => t.reset());
afterAll(() => t.close());

const month = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Dhaka' }).slice(0, 7).replace('-', '');
const post = (token: string, body: Record<string, unknown>) => request(t.app).post('/api/sales').set(bearer(token)).send(body);
const get = (token: string, path: string) => request(t.app).get(`/api/sales${path}`).set(bearer(token));
const act = (token: string, id: string, what: 'resume' | 'deliver') => request(t.app).post(`/api/sales/${id}/${what}`).set(bearer(token));

const setup = async () => {
  const shop = await openTradingShop(t.app);
  const customer = await shop.client('Rahim Store', 'customer', { creditLimit: 500000 });
  const line = (qty: number, over: Record<string, unknown> = {}) => ({ productId: shop.polo.id, qty, price: 125000, ...over });
  const body = (over: Record<string, unknown> = {}) => ({ kind: 'sale', lines: [line(2)], cash: 250000, ...over });
  return { ...shop, customer, line, body };
};

describe('sales', () => {
  it('changes an order until it is billed, keeping its number', async () => {
    const s = await setup();
    const put = (id: string, body: Record<string, unknown>) => request(t.app).put(`/api/sales/${id}`).set(bearer(s.token)).send(body);
    const order = (await post(s.token, s.body({ kind: 'sales-order', clientId: s.customer.id, cash: 0 })).expect(201)).body;

    await post(s.token, s.body({ kind: 'sales-order', cash: 0 })).expect(400);
    await put(order.id, s.body({ kind: 'sales-order' })).expect(400);

    const changed = (await put(order.id, s.body({ kind: 'sales-order', clientId: s.customer.id, lines: [s.line(3)], remarks: 'Friday' })).expect(200)).body;
    expect(changed).toMatchObject({ id: order.id, invoiceNo: order.invoiceNo, total: 375000, cash: 0, due: 0, status: 'Pending', remarks: 'Friday' });
    expect(changed.lines).toHaveLength(1);
    expect(await stockOf(t.app, s.token, s.polo.id)).toBe(0);
    expect(await balanceOf(t.app, s.token, s.customer.id)).toBe(0);

    const sale = (await post(s.token, s.body({ clientId: s.customer.id, orderId: order.id })).expect(201)).body;
    await put(order.id, s.body({ kind: 'sales-order', clientId: s.customer.id })).expect(409);
    await put(sale.id, s.body({ kind: 'sales-order' })).expect(400);

    const other = await openShop(t.app, { shopName: 'Other Shop', shopCode: 'other', email: 'other@example.com' });
    await request(t.app).put(`/api/sales/${order.id}`).set(bearer(other.token)).send(s.body({ kind: 'sales-order', clientId: s.customer.id })).expect(404);
  });

  it('takes stock out and writes the money on the account', async () => {
    const s = await setup();
    const res = await post(s.token, s.body({ clientId: s.customer.id, lines: [s.line(2, { discount: 5000 })], cash: 100000, employee: 'Amzad', payMode: 'Card' })).expect(201);
    expect(res.body).toMatchObject({ invoiceNo: `SI-${month}.1.1`, total: 240000, net: 240000, due: 140000, status: 'Complete', employee: 'Amzad', payMode: 'Card', delivered: false });
    expect(await stockOf(t.app, s.token, s.polo.id)).toBe(-2);
    expect(await balanceOf(t.app, s.token, s.customer.id)).toBe(140000);
  });

  it('needs a customer for an amount due, and keeps to the credit limit', async () => {
    const s = await setup();
    await post(s.token, s.body({ cash: 100000 })).expect(400);
    await post(s.token, s.body()).expect(201);
    await post(s.token, s.body({ clientId: s.customer.id, lines: [s.line(5)], cash: 0 })).expect(409);
    await post(s.token, s.body({ clientId: s.customer.id, lines: [s.line(4)], cash: 0 })).expect(201);
    expect(await balanceOf(t.app, s.token, s.customer.id)).toBe(500000);
  });

  it('does not let two counters pass the credit limit together', async () => {
    const s = await setup();
    const both = await Promise.all([1, 2].map(() => post(s.token, s.body({ clientId: s.customer.id, lines: [s.line(3)], cash: 0 }))));
    expect(both.map((r) => r.status).sort()).toEqual([201, 409]);
    expect(await balanceOf(t.app, s.token, s.customer.id)).toBe(375000);
  });

  it('puts a piece taken back at the counter on the shelf, but never lets the total go below zero', async () => {
    const s = await setup();
    await post(s.token, s.body({ lines: [s.line(2), s.line(-1)], cash: 125000 })).expect(201);
    expect(await stockOf(t.app, s.token, s.polo.id)).toBe(-1);
    await post(s.token, s.body({ lines: [s.line(-1)], cash: 0 })).expect(400);
  });

  it('parks a sale without moving anything, and hands it back once', async () => {
    const s = await setup();
    const held = (await post(s.token, s.body({ cash: 0, hold: true })).expect(201)).body;
    expect(held.status).toBe('Hold');
    expect(await stockOf(t.app, s.token, s.polo.id)).toBe(0);
    expect((await get(s.token, '?kind=sale').expect(200)).body.total).toBe(0);
    expect((await get(s.token, '?kind=sale&status=Hold').expect(200)).body.total).toBe(1);
    await act(s.token, held.id, 'deliver').expect(400);
    expect((await act(s.token, held.id, 'resume').expect(200)).body.lines).toHaveLength(1);
    await act(s.token, held.id, 'resume').expect(404);
  });

  it('cannot resume a finished sale, and delivers it once', async () => {
    const s = await setup();
    const sale = (await post(s.token, s.body()).expect(201)).body;
    await act(s.token, sale.id, 'resume').expect(409);
    expect((await get(s.token, '?kind=sale&delivered=false').expect(200)).body.total).toBe(1);
    await act(s.token, sale.id, 'deliver').expect(200);
    await act(s.token, sale.id, 'deliver').expect(409);
    expect((await get(s.token, '?kind=sale&delivered=true').expect(200)).body.total).toBe(1);
  });

  it('bills an order once', async () => {
    const s = await setup();
    const order = (await post(s.token, s.body({ kind: 'sales-order', clientId: s.customer.id, lines: [s.line(3)] })).expect(201)).body;
    expect(order).toMatchObject({ status: 'Pending', cash: 0, due: 0 });
    expect(await stockOf(t.app, s.token, s.polo.id)).toBe(0);
    const sale = (await post(s.token, s.body({ clientId: s.customer.id, orderId: order.id })).expect(201)).body;
    expect(sale.orderQty).toBe(3);
    expect((await get(s.token, `/${order.id}`).expect(200)).body.status).toBe('Billed');
    await post(s.token, s.body({ clientId: s.customer.id, orderId: order.id })).expect(409);
  });

  it('takes a return back: good pieces to stock, money off the account', async () => {
    const s = await setup();
    const sale = (await post(s.token, s.body({ clientId: s.customer.id, cash: 0 })).expect(201)).body;
    await post(s.token, { kind: 'sales-return', clientId: s.customer.id, refId: sale.id, lines: [s.line(1, { damageQty: 1 })] }).expect(201);
    expect(await stockOf(t.app, s.token, s.polo.id)).toBe(-1);
    expect(await balanceOf(t.app, s.token, s.customer.id)).toBe(0);
    await post(s.token, { kind: 'sales-return', lines: [s.line(1)] }).expect(400);
    await post(s.token, { kind: 'sales-return', lines: [s.line(1)], cash: 125000 }).expect(201);
  });

  it('adds up the Dashboard figures, leaving holds out', async () => {
    const s = await setup();
    await post(s.token, s.body({ clientId: s.customer.id })).expect(201);
    await post(s.token, s.body({ cash: 0, hold: true })).expect(201);
    const summary = (await get(s.token, '/summary').expect(200)).body;
    expect(summary.totals).toEqual({ sale: 250000, salesReturn: 0 });
    expect(summary.pendingDeliveries).toBe(1);
    expect(summary.topProducts).toEqual([{ productId: s.polo.id, name: 'T Shirt Polo', price: 125000, qty: 2, amount: 250000 }]);
    expect(summary.recent.latest).toHaveLength(1);
    expect(summary.topCustomers.month[0]).toMatchObject({ name: 'Rahim Store', invoices: 1, amount: 250000 });
    expect(summary.categories.today).toEqual([{ name: 'Perfume', count: 2 }]);
  });

  it('keeps shops apart, and lets a cashier sell', async () => {
    const s = await setup();
    const sale = (await post(s.token, s.body()).expect(201)).body;
    const other = await openShop(t.app, { email: 'karim@example.com', shopCode: 'karim-store', shopName: 'Karim' });
    await get(other.token, `/${sale.id}`).expect(404);
    await post(other.token, s.body()).expect(400);
    const cashier = await addPerson(t.app, t.db, s.tenantId, 'cashier');
    await post(cashier, s.body()).expect(201);
  });
});
