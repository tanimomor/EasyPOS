import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { addPerson, bearer, openShop } from '../../items-helpers';
import { startTestApp } from '../../setup';

const t = startTestApp();
beforeEach(() => t.reset());
afterAll(() => t.close());

const target = (over: Record<string, unknown> = {}) => ({ type: 'Employee', reference: 'Robin', start: '2026-12-01', end: '2026-12-31', target: 1000000, ...over });

describe('targets', () => {
  it('saves a target and changes its achieved amount', async () => {
    const { token } = await openShop(t.app);
    const a = (await request(t.app).post('/api/targets').set(bearer(token)).send(target()).expect(201)).body;
    expect(a).toMatchObject({ type: 'Employee', reference: 'Robin', target: 1000000, achieved: 0 });
    const changed = (await request(t.app).patch(`/api/targets/${a.id}`).set(bearer(token)).send({ achieved: 500000 }).expect(200)).body;
    expect(changed.achieved).toBe(500000);
  });

  it('refuses an end date before the start date, and a cashier may not use it', async () => {
    const { token, tenantId } = await openShop(t.app);
    await request(t.app).post('/api/targets').set(bearer(token)).send(target({ end: '2026-11-01' })).expect(400);
    const cashier = await addPerson(t.app, t.db, tenantId, 'cashier');
    await request(t.app).get('/api/targets').set(bearer(cashier)).expect(403);
  });
});
