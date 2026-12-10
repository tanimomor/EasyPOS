import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { addPerson, bearer, openShop } from '../../items-helpers';
import { startTestApp } from '../../setup';

const t = startTestApp();
beforeEach(() => t.reset());
afterAll(() => t.close());

const test = async (token: string, over: Record<string, unknown> = {}) =>
  (await request(t.app).post('/api/cylinder-tests').set(bearer(token)).send({ date: '2026-12-08', serial: 'S-1', cylinderNo: 'CYL-1', owner: 'Kasem', ownerPhone: '01700000000', size: '45L', vehicleNo: 'DHK-1', pressure: 4500, seconds: 30, peLimit: 10, actual: 4500, totalExp: 100, permExp: 95, ...over }).expect(201)).body;

describe('cylinder setup', () => {
  it('saves and reads the setup, used for the certificate prefix and retest interval', async () => {
    const { token } = await openShop(t.app);
    expect((await request(t.app).get('/api/cylinder-setup').set(bearer(token)).expect(200)).body).toBeNull();
    await request(t.app).put('/api/cylinder-setup').set(bearer(token)).send({ station: 'City Gas Station', prefix: 'CGS-', padding: 4, peLimit: 10, retestMonths: 12 }).expect(200);
    const setup = (await request(t.app).get('/api/cylinder-setup').set(bearer(token)).expect(200)).body;
    expect(setup).toMatchObject({ station: 'City Gas Station', prefix: 'CGS-', padding: 4, retestMonths: 12 });
  });
});

describe('cylinder tests', () => {
  it('works out the certificate, the elastic expansion, the percent and the pass result', async () => {
    const { token } = await openShop(t.app);
    await request(t.app).put('/api/cylinder-setup').set(bearer(token)).send({ station: 'City Gas Station', prefix: 'CGS-', padding: 4, peLimit: 10, retestMonths: 12 }).expect(200);
    const row = await test(token);
    expect(row).toMatchObject({ cert: 'CGS-0001', elastic: 5, percent: 5, result: 'PASS', next: '2027-12-08' });
  });

  it('fails when the permanent expansion percent is over the setup limit', async () => {
    const { token } = await openShop(t.app);
    const row = await test(token, { totalExp: 100, permExp: 10 });
    expect(row).toMatchObject({ elastic: 90, percent: 90, result: 'FAIL' });
  });

  it('lists, and can be removed, and a cashier may not use it', async () => {
    const { token, tenantId } = await openShop(t.app);
    const row = await test(token);
    const list = (await request(t.app).get('/api/cylinder-tests').set(bearer(token)).expect(200)).body;
    expect(list.items).toHaveLength(1);
    await request(t.app).delete(`/api/cylinder-tests/${row.id}`).set(bearer(token)).expect(204);
    const cashier = await addPerson(t.app, t.db, tenantId, 'cashier');
    await request(t.app).get('/api/cylinder-tests').set(bearer(cashier)).expect(403);
  });
});
