import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { imeis } from '../../../src/modules/imeis/imei.schema';
import { addPerson, bearer, makeGroups, makeProduct, openShop } from '../../items-helpers';
import { startTestApp } from '../../setup';

const t = startTestApp();
beforeEach(() => t.reset());
afterAll(() => t.close());

const second = { email: 'karim@example.com', shopCode: 'karim-store', shopName: 'Karim' };
const month = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Dhaka' }).slice(0, 7).replace('-', '');
const missing = '11111111-1111-4111-8111-111111111111';

describe('item transfer', () => {
  const setup = async () => {
    const shop = await openShop(t.app);
    const groups = await makeGroups(t.app, shop.token);
    const box = await makeProduct(t.app, shop.token, groups, { code: 'BOX' });
    const piece = await makeProduct(t.app, shop.token, groups, { code: 'PIECE' });
    return { ...shop, groups, box, piece };
  };
  const transfer = (token: string, body: Record<string, unknown>) => request(t.app).post('/api/transfers').set(bearer(token)).send(body);
  const stockOf = async (token: string, id: string) => (await request(t.app).get(`/api/products/${id}`).set(bearer(token)).expect(200)).body.stock as number;

  it('shows the next invoice number and counts up', async () => {
    const { token, box, piece } = await setup();
    expect((await request(t.app).get('/api/transfers/next-invoice').set(bearer(token)).expect(200)).body.invoiceNo).toBe(`T-${month}.1.1`);
    const res = await transfer(token, { fromProductId: box.id, toProductId: piece.id, outQty: 1, outPrice: 1200, inQty: 12, inPrice: 100 }).expect(201);
    expect(res.body).toMatchObject({ invoiceNo: `T-${month}.1.1`, outQty: 1, inQty: 12, outPrice: 1200, inPrice: 100 });
    expect((await request(t.app).get('/api/transfers/next-invoice').set(bearer(token)).expect(200)).body.invoiceNo).toBe(`T-${month}.2.1`);
  });

  it('takes stock out of the first item and puts it in the second', async () => {
    const { token, box, piece } = await setup();
    await transfer(token, { fromProductId: box.id, toProductId: piece.id, outQty: 2, outPrice: 1200, inQty: 24, inPrice: 100, remarks: 'opened two boxes' }).expect(201);
    await transfer(token, { fromProductId: box.id, toProductId: piece.id, outQty: 1, outPrice: 1200, inQty: 12, inPrice: 100 }).expect(201);
    expect(await stockOf(token, box.id)).toBe(-3);
    expect(await stockOf(token, piece.id)).toBe(36);
  });

  it('lists the transfers with the item names', async () => {
    const { token, box, piece } = await setup();
    await transfer(token, { fromProductId: box.id, toProductId: piece.id, outQty: 1, outPrice: 1200, inQty: 12, inPrice: 100 }).expect(201);
    const res = await request(t.app).get('/api/transfers').set(bearer(token)).expect(200);
    expect(res.body.items[0]).toMatchObject({ fromCode: 'BOX', toCode: 'PIECE', outQty: 1, inQty: 12 });
    expect((await request(t.app).get('/api/transfers?to=2000-01-01').set(bearer(token)).expect(200)).body.total).toBe(0);
  });

  it('checks the request and moves nothing when it is wrong', async () => {
    const { token, box, piece } = await setup();
    const ok = { fromProductId: box.id, toProductId: piece.id, outQty: 1, outPrice: 1, inQty: 1, inPrice: 1 };
    await transfer(token, { ...ok, toProductId: box.id }).expect(400);
    await transfer(token, { ...ok, outQty: 0 }).expect(400);
    await transfer(token, { ...ok, inQty: 1.5 }).expect(400);
    await transfer(token, { ...ok, outPrice: 1.5 }).expect(400);
    await transfer(token, { ...ok, toProductId: missing }).expect(404);
    expect(await stockOf(token, box.id)).toBe(0);
  });

  it("cannot move another shop's items", async () => {
    const { box, piece } = await setup();
    const b = await openShop(t.app, second);
    await transfer(b.token, { fromProductId: box.id, toProductId: piece.id, outQty: 1, outPrice: 1, inQty: 1, inPrice: 1 }).expect(404);
  });

  it('a cashier can see the next number but cannot transfer', async () => {
    const { tenantId, box, piece } = await setup();
    const cashier = await addPerson(t.app, t.db, tenantId, 'cashier');
    await request(t.app).get('/api/transfers/next-invoice').set(bearer(cashier)).expect(200);
    await transfer(cashier, { fromProductId: box.id, toProductId: piece.id, outQty: 1, outPrice: 1, inQty: 1, inPrice: 1 }).expect(403);
  });
});

describe('IMEI check and change', () => {
  const setup = async () => {
    const shop = await openShop(t.app);
    const groups = await makeGroups(t.app, shop.token);
    const phone = await makeProduct(t.app, shop.token, groups, { code: 'PHONE', imei: true });
    const row = async (serial: string, extra: Record<string, unknown> = {}) => (await t.db.insert(imeis).values({ tenantId: shop.tenantId, productId: phone.id, serial, ...extra }).returning())[0]!;
    return { ...shop, phone, row };
  };

  it('lists serial numbers with the item code and the invoices, and searches them', async () => {
    const { token, row } = await setup();
    await row('1111', { isUsed: true, purchaseInvoice: 'PU-1', salesInvoice: 'SI-9' });
    await row('2222');
    const all = await request(t.app).get('/api/imeis').set(bearer(token)).expect(200);
    expect(all.body.total).toBe(2);
    expect(all.body.items.find((i: { serial: string }) => i.serial === '1111')).toMatchObject({ itemCode: 'PHONE', isUsed: true, purchaseInvoice: 'PU-1', salesInvoice: 'SI-9' });
    expect((await request(t.app).get('/api/imeis?search=SI-9').set(bearer(token)).expect(200)).body.total).toBe(1);
    expect((await request(t.app).get('/api/imeis?search=22').set(bearer(token)).expect(200)).body.items[0].serial).toBe('2222');
  });

  it('changes a serial, and refuses one that another piece has', async () => {
    const { token, row } = await setup();
    const a = await row('1111');
    await row('2222');
    const ok = await request(t.app).patch(`/api/imeis/${a.id}`).set(bearer(token)).send({ serial: '3333' }).expect(200);
    expect(ok.body.serial).toBe('3333');
    const dup = await request(t.app).patch(`/api/imeis/${a.id}`).set(bearer(token)).send({ serial: '2222' }).expect(409);
    expect(dup.body.error.code).toBe('serial_taken');
    await request(t.app).patch(`/api/imeis/${a.id}`).set(bearer(token)).send({ serial: ' ' }).expect(400);
    await request(t.app).patch(`/api/imeis/${missing}`).set(bearer(token)).send({ serial: '9' }).expect(404);
  });

  it('keeps shops apart', async () => {
    const { row } = await setup();
    const a = await row('1111');
    const b = await openShop(t.app, second);
    expect((await request(t.app).get('/api/imeis').set(bearer(b.token)).expect(200)).body.total).toBe(0);
    await request(t.app).patch(`/api/imeis/${a.id}`).set(bearer(b.token)).send({ serial: '5' }).expect(404);
  });

  it('a cashier cannot change a serial', async () => {
    const { tenantId, row } = await setup();
    const a = await row('1111');
    const cashier = await addPerson(t.app, t.db, tenantId, 'cashier');
    await request(t.app).patch(`/api/imeis/${a.id}`).set(bearer(cashier)).send({ serial: '5' }).expect(403);
  });
});

describe('offer and discount', () => {
  const setup = async () => {
    const shop = await openShop(t.app);
    const groups = await makeGroups(t.app, shop.token);
    const item = await makeProduct(t.app, shop.token, groups, { salesPrice: 125000 });
    return { ...shop, item };
  };
  const offer = (token: string, body: Record<string, unknown>) => request(t.app).post('/api/discounts').set(bearer(token)).send(body);

  it('works out the amount from the retail price itself', async () => {
    const { token, item } = await setup();
    const res = await offer(token, { fromDate: '2026-12-01', toDate: '2026-12-31', type: 'item', productId: item.id, percent: 10, amount: 1 }).expect(201);
    expect(res.body).toMatchObject({ refNo: `DI-${month}.1.1`, type: 'item', percent: 10, amount: 12500, fromDate: '2026-12-01' });
    const next = await offer(token, { fromDate: '2026-12-01', toDate: '2026-12-31', type: 'item', productId: item.id, percent: 10.5 }).expect(201);
    expect(next.body).toMatchObject({ refNo: `DI-${month}.2.1`, percent: 10.5, amount: 13125 });
    expect((await request(t.app).get('/api/discounts/next-ref').set(bearer(token)).expect(200)).body.invoiceNo).toBe(`DI-${month}.3.1`);
    const list = await request(t.app).get('/api/discounts').set(bearer(token)).expect(200);
    expect(list.body.total).toBe(2);
    expect(list.body.items[0].refNo).toBe(`DI-${month}.2.1`);
  });

  it('checks the request', async () => {
    const { token, item } = await setup();
    const ok = { fromDate: '2026-12-01', toDate: '2026-12-31', type: 'item', productId: item.id, percent: 10 };
    await offer(token, { ...ok, fromDate: '2027-01-01' }).expect(400);
    await offer(token, { ...ok, type: 'value' }).expect(400);
    await offer(token, { ...ok, percent: 0 }).expect(400);
    await offer(token, { ...ok, percent: 101 }).expect(400);
    await offer(token, { ...ok, percent: 10.123 }).expect(400);
    await offer(token, { ...ok, fromDate: 'tomorrow' }).expect(400);
    await offer(token, { ...ok, productId: missing }).expect(404);
  });

  it("cannot use another shop's item", async () => {
    const { item } = await setup();
    const b = await openShop(t.app, second);
    await offer(b.token, { fromDate: '2026-12-01', toDate: '2026-12-31', type: 'item', productId: item.id, percent: 5 }).expect(404);
  });
});

describe('label design', () => {
  it('starts with the shop name as the branch, and keeps what was saved', async () => {
    const { token } = await openShop(t.app);
    const first = await request(t.app).get('/api/settings/label-design').set(bearer(token)).expect(200);
    expect(first.body.branchName).toBe('Rahim Electronics');
    expect(first.body.lines).toEqual({ department: false, branch: true, name: true, price: true, footer: false });
    const design = { ...first.body, branchName: 'Main store', lines: { ...first.body.lines, department: true } };
    await request(t.app).put('/api/settings/label-design').set(bearer(token)).send(design).expect(200);
    const again = await request(t.app).get('/api/settings/label-design').set(bearer(token)).expect(200);
    expect(again.body).toEqual(design);
    await request(t.app).put('/api/settings/label-design').set(bearer(token)).send({ ...design, fontSize: { ...design.fontSize, name: 0 } }).expect(400);
  });

  it('is kept per shop', async () => {
    const a = await openShop(t.app);
    const b = await openShop(t.app, second);
    const design = (await request(t.app).get('/api/settings/label-design').set(bearer(a.token))).body;
    await request(t.app).put('/api/settings/label-design').set(bearer(a.token)).send({ ...design, branchName: 'A only' }).expect(200);
    expect((await request(t.app).get('/api/settings/label-design').set(bearer(b.token)).expect(200)).body.branchName).toBe('Karim');
  });
});
