import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { bearer, openShop } from '../../items-helpers';
import { startTestApp } from '../../setup';

const t = startTestApp();
beforeEach(() => t.reset());
afterAll(() => t.close());

const pending = async (token: string, over: Record<string, unknown> = {}) =>
  (await request(t.app).post('/api/pending-checks').set(bearer(token)).send({ date: '2026-12-08', name: 'Kasem', checkNo: 'CHK-1', issueDate: '2026-12-01', type: 'Receive', amount: 50000, ...over }).expect(201)).body as { id: string; voucher: string };

describe('pending checks', () => {
  it('numbers each voucher and can be changed or removed', async () => {
    const { token } = await openShop(t.app);
    const a = await pending(token);
    expect(a.voucher).toBe('PCE-1');
    const b = await pending(token, { name: 'Robin' });
    expect(b.voucher).toBe('PCE-2');
    await request(t.app).patch(`/api/pending-checks/${a.id}`).set(bearer(token)).send({ amount: 60000 }).expect(200);
    await request(t.app).delete(`/api/pending-checks/${a.id}`).set(bearer(token)).expect(204);
    expect((await request(t.app).get('/api/pending-checks').set(bearer(token)).expect(200)).body.total).toBe(1);
  });

  it('checks the body', async () => {
    const { token } = await openShop(t.app);
    await request(t.app).post('/api/pending-checks').set(bearer(token)).send({ date: '2026-12-08', name: '', checkNo: 'C1', issueDate: '2026-12-01', amount: 100 }).expect(400);
  });
});

describe('check vouchers against a pending check', () => {
  it('takes the pending check amount as its balance, at the time it is saved', async () => {
    const { token } = await openShop(t.app);
    await pending(token, { type: 'Receive', checkNo: 'CHK-9', amount: 70000 });
    const v = (await request(t.app).post('/api/check-receives').set(bearer(token)).send({ date: '2026-12-08', name: 'Kasem', checkNo: 'CHK-9', mode: 'Cash', amount: 70000 }).expect(201)).body;
    expect(v).toMatchObject({ voucher: 'PCR-1', balance: 70000, mode: 'Cash' });
  });

  it('needs a bank account when the mode is Bank', async () => {
    const { token } = await openShop(t.app);
    await request(t.app).post('/api/check-payments').set(bearer(token)).send({ date: '2026-12-08', name: 'Kasem', mode: 'Bank', amount: 1000 }).expect(400);
    await request(t.app).post('/api/check-payments').set(bearer(token)).send({ date: '2026-12-08', name: 'Kasem', mode: 'Bank', bankId: '00000000-0000-4000-8000-000000000000', amount: 1000 }).expect(404);
  });

  it('changes a voucher', async () => {
    const { token } = await openShop(t.app);
    const v = (await request(t.app).post('/api/check-payments').set(bearer(token)).send({ date: '2026-12-08', name: 'Kasem', mode: 'Cash', amount: 1000 }).expect(201)).body;
    const changed = (await request(t.app).patch(`/api/check-payments/${v.id}`).set(bearer(token)).send({ amount: 2000, note: 'adjusted' }).expect(200)).body;
    expect(changed).toMatchObject({ amount: 2000, note: 'adjusted' });
  });
});
