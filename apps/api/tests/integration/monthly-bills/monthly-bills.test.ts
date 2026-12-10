import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { bearer, openShop } from '../../items-helpers';
import { startTestApp } from '../../setup';

const t = startTestApp();
beforeEach(() => t.reset());
afterAll(() => t.close());

describe('bill items', () => {
  it('numbers each item and keeps a change', async () => {
    const { token } = await openShop(t.app);
    const a = (await request(t.app).post('/api/bill-items').set(bearer(token)).send({ name: 'Internet', price: 50000 }).expect(201)).body;
    expect(a.code).toBe('GBI00001');
    const changed = (await request(t.app).patch(`/api/bill-items/${a.id}`).set(bearer(token)).send({ active: false }).expect(200)).body;
    expect(changed).toMatchObject({ active: false, name: 'Internet', price: 50000 });
  });
});

describe('billing', () => {
  it('works out each line and the net, from a discount percent or a tax percent', async () => {
    const { token } = await openShop(t.app);
    const item = (await request(t.app).post('/api/bill-items').set(bearer(token)).send({ name: 'Internet', price: 50000 }).expect(201)).body;
    const b = (await request(t.app).post('/api/billings').set(bearer(token)).send({ date: '2026-12-08', clientName: 'Kasem', discountPct: 10, taxPct: 5, lines: [{ billItemId: item.id, qty: 2, price: 50000 }] }).expect(201)).body;
    // total 100000, discount 10% = 10000, taxed on 90000 at 5% = 4500, net = 94500
    expect(b).toMatchObject({ billNo: expect.stringMatching(/^GB-/), total: 100000, discountAmt: 10000, taxAmt: 4500, net: 94500, qty: 2 });
    expect(b.lines[0]).toMatchObject({ code: item.code, name: 'Internet', amount: 100000 });
  });

  it('needs at least one line and a known bill item', async () => {
    const { token } = await openShop(t.app);
    await request(t.app).post('/api/billings').set(bearer(token)).send({ date: '2026-12-08', clientName: 'Kasem', lines: [] }).expect(400);
    await request(t.app).post('/api/billings').set(bearer(token)).send({ date: '2026-12-08', clientName: 'Kasem', lines: [{ billItemId: '00000000-0000-4000-8000-000000000000', qty: 1, price: 1000 }] }).expect(404);
  });
});

describe('bill settings', () => {
  it('works out the net from the total, the discount and the tax', async () => {
    const { token } = await openShop(t.app);
    const s = (await request(t.app).post('/api/bill-settings').set(bearer(token)).send({ date: '2026-12-08', month: 'December', customer: 'Kasem', total: 100000, discountAmt: 5000, taxAmt: 2000 }).expect(201)).body;
    expect(s.net).toBe(97000);
  });
});
