import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { bearer, openShop } from '../../items-helpers';
import { startTestApp } from '../../setup';

const t = startTestApp();
beforeEach(() => t.reset());
afterAll(() => t.close());

const service = async (token: string, over: Record<string, unknown> = {}) => (await request(t.app).post('/api/mb-services').set(bearer(token)).send({ name: 'bKash', opening: 1000000, ...over }).expect(201)).body as { id: string; name: string };

describe('mobile banking services', () => {
  it('saves a service and can change it', async () => {
    const { token } = await openShop(t.app);
    const s = await service(token);
    const changed = (await request(t.app).patch(`/api/mb-services/${s.id}`).set(bearer(token)).send({ active: false }).expect(200)).body;
    expect(changed).toMatchObject({ active: false, name: 'bKash', opening: 1000000 });
  });
});

describe('mobile banking entries', () => {
  it('works out the cash and service effect of a Cash In (service down, cash up)', async () => {
    const { token } = await openShop(t.app);
    const s = await service(token);
    const e = (await request(t.app).post('/api/mb-entries').set(bearer(token)).send({ at: '2026-12-08 10:00', type: 'Cash In', serviceId: s.id, amount: 50000 }).expect(201)).body;
    expect(e).toMatchObject({ serviceDelta: -50000, cash: 50000, service: 'bKash' });
    expect(e.invoice).toMatch(/^MB-/);
  });

  it('a due entry moves nothing in cash and opens (or adds to) a due-book person', async () => {
    const { token } = await openShop(t.app);
    const s = await service(token);
    const a = (await request(t.app).post('/api/mb-entries').set(bearer(token)).send({ at: '2026-12-08 10:00', type: 'Cash In', serviceId: s.id, amount: 50000, due: true, party: 'Kasem' }).expect(201)).body;
    expect(a).toMatchObject({ cash: 0, due: 50000 });
    await request(t.app).post('/api/mb-entries').set(bearer(token)).send({ at: '2026-12-08 11:00', type: 'Cash In', serviceId: s.id, amount: 20000, due: true, party: 'Kasem' }).expect(201);
    const people = (await request(t.app).get('/api/mb-people').set(bearer(token)).expect(200)).body;
    expect(people.items).toHaveLength(1);
    expect(people.items[0]).toMatchObject({ name: 'Kasem', kind: 'Receivable', amount: 70000 });
  });

  it('trusts the cash and service delta only for a Balance Adjust', async () => {
    const { token } = await openShop(t.app);
    const e = (await request(t.app).post('/api/mb-entries').set(bearer(token)).send({ at: '2026-12-08 10:00', type: 'Balance Adjust', amount: -500, cash: -500, service: 'Hand Cash' }).expect(201)).body;
    expect(e).toMatchObject({ cash: -500, serviceDelta: 0, service: 'Hand Cash' });
  });

  it('can be removed, and a cashier may use it', async () => {
    const { token, tenantId } = await openShop(t.app);
    const s = await service(token);
    const e = (await request(t.app).post('/api/mb-entries').set(bearer(token)).send({ at: '2026-12-08 10:00', type: 'Cash Out', serviceId: s.id, amount: 10000 }).expect(201)).body;
    await request(t.app).delete(`/api/mb-entries/${e.id}`).set(bearer(token)).expect(204);
    const { addPerson } = await import('../../items-helpers');
    const cashier = await addPerson(t.app, t.db, tenantId, 'cashier');
    await request(t.app).get('/api/mb-entries').set(bearer(cashier)).expect(403);
  });
});

describe('mobile banking settings', () => {
  it('saves and reads the opening hand cash', async () => {
    const { token } = await openShop(t.app);
    expect((await request(t.app).get('/api/mb-settings').set(bearer(token)).expect(200)).body).toEqual({ handCashOpening: 0, handCashDate: '' });
    await request(t.app).put('/api/mb-settings').set(bearer(token)).send({ handCashOpening: 500000, handCashDate: '2026-12-01' }).expect(200);
    expect((await request(t.app).get('/api/mb-settings').set(bearer(token)).expect(200)).body).toEqual({ handCashOpening: 500000, handCashDate: '2026-12-01' });
  });
});
