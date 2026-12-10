import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { addPerson, bearer, openShop } from '../../items-helpers';
import { startTestApp } from '../../setup';

const t = startTestApp();
beforeEach(() => t.reset());
afterAll(() => t.close());

const bank = async (token: string, over: Record<string, unknown> = {}) =>
  (await request(t.app).post('/api/banks').set(bearer(token)).send({ accountName: 'Islami Bank', accountNo: '12345', opening: 100000, ...over }).expect(201)).body as { id: string; balance: number };
const move = (token: string, path: 'bank-receives' | 'bank-payments' | 'bank-charges', data: Record<string, unknown>) => request(t.app).post(`/api/${path}`).set(bearer(token)).send(data);
const get = (token: string, path: string) => request(t.app).get(`/api/${path}`).set(bearer(token));

describe('bank accounts', () => {
  it('works out the balance from entries, never typed', async () => {
    const { token } = await openShop(t.app);
    const b = await bank(token);
    expect(b.balance).toBe(100000);
    await move(token, 'bank-receives', { date: '2026-12-08', bankId: b.id, amount: 50000 }).expect(201);
    await move(token, 'bank-payments', { date: '2026-12-08', bankId: b.id, amount: 20000 }).expect(201);
    await move(token, 'bank-charges', { date: '2026-12-08', bankId: b.id, amount: 5000, chargeType: 'SMS Charge' }).expect(201);
    const list = (await get(token, 'banks').expect(200)).body.items as Array<{ id: string; balance: number }>;
    expect(list.find((x) => x.id === b.id)?.balance).toBe(125000);
  });

  it('numbers each direction on its own, and carries the bank name and account number', async () => {
    const { token } = await openShop(t.app);
    const b = await bank(token, { accountName: 'DBBL' });
    const r1 = (await move(token, 'bank-receives', { date: '2026-12-08', bankId: b.id, amount: 1000 }).expect(201)).body;
    const p1 = (await move(token, 'bank-payments', { date: '2026-12-08', bankId: b.id, amount: 1000 }).expect(201)).body;
    expect(r1.invoiceNo).toMatch(/^BR-/);
    expect(p1.invoiceNo).toMatch(/^BP-/);
    expect(r1).toMatchObject({ bankName: 'DBBL', accountNo: '12345' });
  });

  it('changes a bank and keeps each shop to its own', async () => {
    const { token, tenantId } = await openShop(t.app);
    const b = await bank(token);
    const changed = (await request(t.app).patch(`/api/banks/${b.id}`).set(bearer(token)).send({ active: false }).expect(200)).body;
    // A change that leaves a field out must keep it, not reset it to its default.
    expect(changed).toMatchObject({ active: false, accountName: 'Islami Bank', accountNo: '12345', opening: 100000 });
    const cashier = await addPerson(t.app, t.db, tenantId, 'cashier');
    await get(cashier, 'banks').expect(403);
  });

  it('checks the body', async () => {
    const { token } = await openShop(t.app);
    await request(t.app).post('/api/banks').set(bearer(token)).send({ accountName: '', accountNo: '1' }).expect(400);
    const b = await bank(token);
    await move(token, 'bank-receives', { date: '2026-12-08', bankId: b.id, amount: 0 }).expect(400);
    await move(token, 'bank-receives', { date: '2026-12-08', bankId: '00000000-0000-4000-8000-000000000000', amount: 100 }).expect(404);
  });
});
