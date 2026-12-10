import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { addPerson, bearer, openShop } from '../../items-helpers';
import { startTestApp } from '../../setup';

const t = startTestApp();
beforeEach(() => t.reset());
afterAll(() => t.close());

const asset = async (token: string, over: Record<string, unknown> = {}) =>
  (await request(t.app).post('/api/assets').set(bearer(token)).send({ name: 'Dell Laptop', purchaseDate: '2026-01-01', cost: 10000000, depreciation: 20, salvage: 1000000, ...over }).expect(201)).body as { id: string; code: string; bookValue: number };

describe('assets', () => {
  it('numbers each asset and works out its book value from the depreciation', async () => {
    const { token } = await openShop(t.app);
    const a = await asset(token);
    expect(a.code).toBe('AST-0001');
    // A year at 20%/yr on 100,000.00 taka (in poisha) loses about 20,000.00; book value should sit near 80,000.00 after ~1 year.
    expect(a.bookValue).toBeLessThan(10000000);
    expect(a.bookValue).toBeGreaterThanOrEqual(1000000);
    const b = (await asset(token)).code;
    expect(b).toBe('AST-0002');
  });

  it('changes an asset, and keeps each shop to its own', async () => {
    const { token, tenantId } = await openShop(t.app);
    const a = await asset(token);
    const changed = (await request(t.app).patch(`/api/assets/${a.id}`).set(bearer(token)).send({ location: 'HQ' }).expect(200)).body;
    // A change that leaves a field out must keep it, not reset it to its default.
    expect(changed).toMatchObject({ location: 'HQ', name: 'Dell Laptop', cost: 10000000, depreciation: 20 });
    const cashier = await addPerson(t.app, t.db, tenantId, 'cashier');
    await request(t.app).get('/api/assets').set(bearer(cashier)).expect(403);
  });

  it('records maintenance against an asset', async () => {
    const { token } = await openShop(t.app);
    const a = await asset(token);
    const m = (await request(t.app).post('/api/assets/maintenance').set(bearer(token)).send({ date: '2026-12-08', assetId: a.id, work: 'Screen change', amount: 50000 }).expect(201)).body;
    expect(m).toMatchObject({ assetCode: a.code, assetName: 'Dell Laptop', amount: 50000 });
    await request(t.app).delete(`/api/assets/maintenance/${m.id}`).set(bearer(token)).expect(204);
    expect((await request(t.app).get('/api/assets/maintenance').set(bearer(token)).expect(200)).body.total).toBe(0);
  });

  it('disposes an asset, moves its status, and refuses a second disposal', async () => {
    const { token } = await openShop(t.app);
    const a = await asset(token);
    const d = (await request(t.app).post('/api/assets/disposals').set(bearer(token)).send({ date: '2026-12-08', assetId: a.id, type: 'Sold', amount: 9000000 }).expect(201)).body;
    expect(d.gain).toBe(9000000 - d.bookValue);
    await request(t.app).post('/api/assets/disposals').set(bearer(token)).send({ date: '2026-12-08', assetId: a.id, type: 'Scrapped', amount: 0 }).expect(409);
  });

  it('checks the body', async () => {
    const { token } = await openShop(t.app);
    await request(t.app).post('/api/assets').set(bearer(token)).send({ name: 'X', purchaseDate: '2026-01-01', cost: 0 }).expect(400);
  });
});
