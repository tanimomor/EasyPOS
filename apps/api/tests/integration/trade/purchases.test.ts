import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { addPerson, bearer, openShop } from '../../items-helpers';
import { startTestApp } from '../../setup';
import { balanceOf, openTradingShop, stockOf } from '../../trade-helpers';

const t = startTestApp();
beforeEach(() => t.reset());
afterAll(() => t.close());

const month = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Dhaka' }).slice(0, 7).replace('-', '');
const post = (token: string, body: Record<string, unknown>) => request(t.app).post('/api/purchases').set(bearer(token)).send(body);
const get = (token: string, path: string) => request(t.app).get(`/api/purchases${path}`).set(bearer(token));

const setup = async () => {
  const shop = await openTradingShop(t.app);
  const supplier = await shop.client('Walton', 'supplier');
  const line = (qty: number, over: Record<string, unknown> = {}) => ({ productId: shop.polo.id, qty, price: 50000, billingPrice: 51000, ...over });
  const body = (over: Record<string, unknown> = {}) => ({ kind: 'purchase', clientId: supplier.id, lines: [line(10)], ...over });
  return { ...shop, supplier, line, body };
};

describe('purchases', () => {
  it('brings stock in, sets the prices and adds what we owe to the supplier', async () => {
    const s = await setup();
    const res = await post(s.token, s.body({ lines: [s.line(10, { retailPrice: 130000 })], transport: 1000, discount: 500, cash: 100000 })).expect(201);
    expect(res.body).toMatchObject({ invoiceNo: `PU-${month}.1.1`, total: 500000, billingTotal: 510000, net: 500500, cash: 100000, due: 400500, status: 'Complete', clientName: 'Walton' });
    expect(res.body.lines[0]).toMatchObject({ code: 'I100001', name: 'T Shirt Polo', unit: 'Pcs', category: 'Perfume' });
    expect(await stockOf(t.app, s.token, s.polo.id)).toBe(10);
    expect(await balanceOf(t.app, s.token, s.supplier.id)).toBe(-400500);
    const item = (await request(t.app).get(`/api/products/${s.polo.id}`).set(bearer(s.token)).expect(200)).body;
    expect(item).toMatchObject({ purchasePrice: 50000, salesPrice: 130000, wholesalePrice: 92000 });
  });

  it('never takes more cash than the net', async () => {
    const s = await setup();
    const res = await post(s.token, s.body({ cash: 999999999 })).expect(201);
    expect(res.body).toMatchObject({ cash: 500000, due: 0 });
    expect(await balanceOf(t.app, s.token, s.supplier.id)).toBe(0);
  });

  it('moves nothing for an order, and closes it once when it is received', async () => {
    const s = await setup();
    const order = (await post(s.token, s.body({ kind: 'purchase-order', cash: 5000 })).expect(201)).body;
    expect(order).toMatchObject({ status: 'Pending', cash: 0, due: 0 });
    expect(await stockOf(t.app, s.token, s.polo.id)).toBe(0);
    expect(await balanceOf(t.app, s.token, s.supplier.id)).toBe(0);

    const bought = (await post(s.token, s.body({ orderId: order.id, lines: [s.line(8)] })).expect(201)).body;
    expect(bought.orderQty).toBe(10);
    expect((await get(s.token, `/${order.id}`).expect(200)).body.status).toBe('Received');
    await post(s.token, s.body({ orderId: order.id })).expect(409);
    expect(await stockOf(t.app, s.token, s.polo.id)).toBe(8);
  });

  it('takes returned and damaged pieces out again and gives the account back', async () => {
    const s = await setup();
    const bought = (await post(s.token, s.body()).expect(201)).body;
    await post(s.token, s.body({ kind: 'purchase-return', refId: bought.id, lines: [s.line(2, { damageQty: 1 })] })).expect(201);
    expect(await stockOf(t.app, s.token, s.polo.id)).toBe(7);
    expect(await balanceOf(t.app, s.token, s.supplier.id)).toBe(-350000);
    const summary = (await get(s.token, '/summary').expect(200)).body;
    expect(summary.totals).toEqual({ purchase: 500000, purchaseReturn: 150000 });
    expect(summary.days).toHaveLength(2);
  });

  it('saves nothing when something is wrong', async () => {
    const s = await setup();
    const customer = await s.client('Kasem', 'customer');
    await post(s.token, s.body({ lines: [] })).expect(400);
    await post(s.token, s.body({ lines: [s.line(0)] })).expect(400);
    await post(s.token, s.body({ lines: [s.line(1.5)] })).expect(400);
    await post(s.token, s.body({ discount: 600000 })).expect(400);
    await post(s.token, s.body({ clientId: customer.id })).expect(400);
    await post(s.token, s.body({ lines: [s.line(1, { productId: '11111111-1111-4111-8111-111111111111' })] })).expect(400);
    expect((await get(s.token, '?kind=purchase').expect(200)).body.total).toBe(0);
    expect(await stockOf(t.app, s.token, s.polo.id)).toBe(0);
  });

  it('numbers documents made at the same moment one after the other', async () => {
    const s = await setup();
    const results = await Promise.all([1, 2, 3].map(() => post(s.token, s.body()).expect(201)));
    expect(results.map((r) => r.body.invoiceNo).sort()).toEqual([1, 2, 3].map((n) => `PU-${month}.${n}.1`));
  });

  it('lists with search and keeps shops apart', async () => {
    const s = await setup();
    const bought = (await post(s.token, s.body()).expect(201)).body;
    expect((await get(s.token, '?kind=purchase&search=walt').expect(200)).body.total).toBe(1);
    expect((await get(s.token, '?kind=purchase&search=nobody').expect(200)).body.total).toBe(0);
    expect((await get(s.token, '?kind=purchase&to=2000-01-01').expect(200)).body.total).toBe(0);
    const other = await openShop(t.app, { email: 'karim@example.com', shopCode: 'karim-store', shopName: 'Karim' });
    await get(other.token, `/${bought.id}`).expect(404);
    await post(other.token, s.body()).expect(400);
  });

  it('is closed to a cashier', async () => {
    const s = await setup();
    const cashier = await addPerson(t.app, t.db, s.tenantId, 'cashier');
    await get(cashier, '?kind=purchase').expect(403);
    await post(cashier, s.body()).expect(403);
  });
});
