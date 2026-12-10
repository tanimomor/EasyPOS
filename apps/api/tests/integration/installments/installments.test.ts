import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { bearer, openShop } from '../../items-helpers';
import { startTestApp } from '../../setup';

const t = startTestApp();
beforeEach(() => t.reset());
afterAll(() => t.close());

const inst = (over: Record<string, unknown> = {}) => ({ invoice: 'SI-1', clientName: 'Kasem', total: 1000000, down: 200000, type: 'Monthly', date: '2026-12-08', amount: 100000, count: 8, ...over });

describe('installments', () => {
  it('numbers each installment and works out the remaining amount', async () => {
    const { token } = await openShop(t.app);
    const a = (await request(t.app).post('/api/installments').set(bearer(token)).send(inst()).expect(201)).body;
    expect(a).toMatchObject({ remaining: 800000, paid: 0, complete: false });
    expect(a.installmentId).toMatch(/^INST-/);
    const changed = (await request(t.app).patch(`/api/installments/${a.id}`).set(bearer(token)).send({ paid: 2, down: 300000 }).expect(200)).body;
    expect(changed).toMatchObject({ paid: 2, remaining: 700000 });
  });

  it('checks the body, and a cashier may use it', async () => {
    const { token, tenantId } = await openShop(t.app);
    await request(t.app).post('/api/installments').set(bearer(token)).send(inst({ amount: 0 })).expect(400);
    const { addPerson } = await import('../../items-helpers');
    const cashier = await addPerson(t.app, t.db, tenantId, 'cashier');
    await request(t.app).post('/api/installments').set(bearer(cashier)).send(inst()).expect(201);
  });
});
