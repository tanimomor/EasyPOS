import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { bearer, makeGroups, makeProduct, openShop } from '../../items-helpers';
import { startTestApp } from '../../setup';

const t = startTestApp();
beforeEach(() => t.reset());
afterAll(() => t.close());

describe('utility documents', () => {
  it('works out each line and the totals (transport, discount, cash, due), never trusted from the screen', async () => {
    const { token } = await openShop(t.app);
    const groups = await makeGroups(t.app, token);
    const item = await makeProduct(t.app, token, groups);
    const doc = (await request(t.app).post('/api/transfer-docs').set(bearer(token)).send({ date: '2026-12-08', fromBranch: 'Main', toBranch: 'Branch 2', transport: 5000, cash: 50000, lines: [{ itemId: item.id, qty: 2, price: 100000 }] }).expect(201)).body;
    expect(doc).toMatchObject({ kind: 'transfer', total: 200000, net: 205000, due: 155000, itemCount: 1, totalQty: 2 });
    expect(doc.invoice).toMatch(/^TR-/);
    expect(doc.lines[0]).toMatchObject({ itemCode: item.code, name: item.name, amount: 200000 });
  });

  it('a discount percent is used over a typed discount amount', async () => {
    const { token } = await openShop(t.app);
    const groups = await makeGroups(t.app, token);
    const item = await makeProduct(t.app, token, groups);
    const doc = (await request(t.app).post('/api/quotations').set(bearer(token)).send({ date: '2026-12-08', discountPct: 10, discountAmt: 999, lines: [{ itemId: item.id, qty: 1, price: 100000 }] }).expect(201)).body;
    expect(doc).toMatchObject({ discountAmt: 10000, net: 90000 });
  });

  it('numbers each kind on its own, and can be removed', async () => {
    const { token } = await openShop(t.app);
    const groups = await makeGroups(t.app, token);
    const item = await makeProduct(t.app, token, groups);
    const a = (await request(t.app).post('/api/chalans').set(bearer(token)).send({ date: '2026-12-08', lines: [{ itemId: item.id, qty: 1 }] }).expect(201)).body;
    expect(a.invoice).toMatch(/^CH-/);
    await request(t.app).delete(`/api/chalans/${a.id}`).set(bearer(token)).expect(204);
    expect((await request(t.app).get('/api/chalans').set(bearer(token)).expect(200)).body.total).toBe(0);
  });

  it('checks the body and a missing item', async () => {
    const { token } = await openShop(t.app);
    await request(t.app).post('/api/damages').set(bearer(token)).send({ date: '2026-12-08', lines: [] }).expect(400);
    await request(t.app).post('/api/damages').set(bearer(token)).send({ date: '2026-12-08', lines: [{ itemId: '00000000-0000-4000-8000-000000000000', qty: 1 }] }).expect(404);
  });
});
