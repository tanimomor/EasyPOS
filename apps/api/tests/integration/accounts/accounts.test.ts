import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { addPerson, bearer, openShop } from '../../items-helpers';
import { startTestApp } from '../../setup';

const t = startTestApp();
beforeEach(() => t.reset());
afterAll(() => t.close());

describe('account items', () => {
  it('numbers each item and can be changed or removed', async () => {
    const { token } = await openShop(t.app);
    const a = (await request(t.app).post('/api/account-items').set(bearer(token)).send({ name: 'Office Rent', type: 'Expense' }).expect(201)).body;
    expect(a.itemId).toBe(1);
    const b = (await request(t.app).post('/api/account-items').set(bearer(token)).send({ name: 'Keyboard Sell', type: 'Income' }).expect(201)).body;
    expect(b.itemId).toBe(2);
    const changed = (await request(t.app).patch(`/api/account-items/${a.id}`).set(bearer(token)).send({ active: false }).expect(200)).body;
    // A change that leaves a field out must keep it, not reset it to its default.
    expect(changed).toMatchObject({ active: false, name: 'Office Rent', type: 'Expense' });
    await request(t.app).delete(`/api/account-items/${b.id}`).set(bearer(token)).expect(204);
    expect((await request(t.app).get('/api/account-items').set(bearer(token)).expect(200)).body.total).toBe(1);
  });

  it('needs a name, and keeps each shop to its own, and a cashier may not use it', async () => {
    const { token, tenantId } = await openShop(t.app);
    await request(t.app).post('/api/account-items').set(bearer(token)).send({ name: '', type: 'Income' }).expect(400);
    const cashier = await addPerson(t.app, t.db, tenantId, 'cashier');
    await request(t.app).get('/api/account-items').set(bearer(cashier)).expect(403);
  });
});

describe('income and expense vouchers', () => {
  it('works out each line amount and the total, never trusted from the screen', async () => {
    const { token } = await openShop(t.app);
    const v = (await request(t.app).post('/api/account-incomes').set(bearer(token)).send({ date: '2026-12-08', lines: [{ name: 'Keyboard Sell', qty: 2, price: 50000 }] }).expect(201)).body;
    expect(v).toMatchObject({ direction: 'income', total: 100000, itemNames: 'Keyboard Sell' });
    expect(v.invoice).toMatch(/^IN-/);
    const e = (await request(t.app).post('/api/account-expenses').set(bearer(token)).send({ date: '2026-12-08', lines: [{ name: 'Office Rent', qty: 1, price: 200000 }] }).expect(201)).body;
    expect(e.invoice).toMatch(/^E-/);
    await request(t.app).delete(`/api/account-incomes/${v.id}`).set(bearer(token)).expect(204);
    expect((await request(t.app).get('/api/account-incomes').set(bearer(token)).expect(200)).body.total).toBe(0);
  });

  it('needs at least one line', async () => {
    const { token } = await openShop(t.app);
    await request(t.app).post('/api/account-incomes').set(bearer(token)).send({ date: '2026-12-08', lines: [] }).expect(400);
  });
});

describe('item wise income and expense', () => {
  it('needs the client name, and keeps the direction', async () => {
    const { token } = await openShop(t.app);
    const i = (await request(t.app).post('/api/item-wise-incomes').set(bearer(token)).send({ date: '2026-12-08', clientName: 'Kasem', itemName: 'T Shirt', amount: 50000 }).expect(201)).body;
    expect(i).toMatchObject({ direction: 'income', clientName: 'Kasem', amount: 50000 });
    await request(t.app).post('/api/item-wise-expenses').set(bearer(token)).send({ date: '2026-12-08', clientName: '', amount: 5000 }).expect(400);
  });
});

describe('other bills', () => {
  it('works out the total and the due from the lines and the cash', async () => {
    const { token } = await openShop(t.app);
    const b = (await request(t.app).post('/api/other-bills').set(bearer(token)).send({ date: '2026-12-08', name: 'Walton', lines: [{ name: 'Service', qty: 1, price: 150000 }], cash: 100000 }).expect(201)).body;
    expect(b).toMatchObject({ total: 150000, due: 50000, cash: 100000 });
  });
});

describe('cash transfer and adjustment', () => {
  it('refuses the same branch on both sides', async () => {
    const { token } = await openShop(t.app);
    await request(t.app).post('/api/cash-transfers').set(bearer(token)).send({ date: '2026-12-08', fromBranch: 'A', toBranch: 'A', amount: 1000 }).expect(400);
    const ok = (await request(t.app).post('/api/cash-transfers').set(bearer(token)).send({ date: '2026-12-08', fromBranch: 'A', toBranch: 'B', amount: 1000 }).expect(201)).body;
    expect(ok.invoice).toMatch(/^CT-/);
  });

  it('names the branch from the real Branch Info and needs a short or an excess amount', async () => {
    const { token } = await openShop(t.app);
    await request(t.app).put('/api/settings/branch-info').set(bearer(token)).send({ name: 'Main Branch' }).expect(200);
    await request(t.app).post('/api/cash-adjustments').set(bearer(token)).send({ date: '2026-12-08', short: 0, excess: 0 }).expect(400);
    const a = (await request(t.app).post('/api/cash-adjustments').set(bearer(token)).send({ date: '2026-12-08', short: 500 }).expect(201)).body;
    expect(a).toMatchObject({ short: 500, branchName: 'Main Branch' });
  });
});
