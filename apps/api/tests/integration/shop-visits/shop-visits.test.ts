import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { addPerson, bearer, openShop } from '../../items-helpers';
import { startTestApp } from '../../setup';

const t = startTestApp();
beforeEach(() => t.reset());
afterAll(() => t.close());

const body = (over: Record<string, unknown> = {}) => ({ visitDate: '2026-12-08', name: 'Rahim Store', ...over });
const post = (token: string, data: Record<string, unknown>) => request(t.app).post('/api/shop-visits').set(bearer(token)).send(data);
const get = (token: string, path = '') => request(t.app).get(`/api/shop-visits${path}`).set(bearer(token));

describe('shop visits', () => {
  it('needs a sign-in', async () => {
    await request(t.app).get('/api/shop-visits').expect(401);
  });

  it('records a visit and keeps who entered it', async () => {
    const { token, user } = await openShop(t.app);
    const a = (await post(token, body({ clientType: 'New', mobile: '01812345678', visitedBy: 'Demo', purpose: 'Introduce the shop' })).expect(201)).body;
    expect(a).toMatchObject({ visitDate: '2026-12-08', clientType: 'New', name: 'Rahim Store', mobile: '01812345678', visitedBy: 'Demo', purpose: 'Introduce the shop', entry: user.name });
  });

  it('defaults the client type to Client', async () => {
    const { token } = await openShop(t.app);
    expect((await post(token, body()).expect(201)).body.clientType).toBe('Client');
  });

  it('lists newest visit date first, searches, and filters by date', async () => {
    const { token } = await openShop(t.app);
    await post(token, body({ visitDate: '2026-12-01', name: 'A Store', visitedBy: 'Karim' })).expect(201);
    await post(token, body({ visitDate: '2026-12-09', name: 'B Store', visitedBy: 'Rahim' })).expect(201);
    const all = (await get(token).expect(200)).body;
    expect(all.items.map((v: { name: string }) => v.name)).toEqual(['B Store', 'A Store']);
    expect((await get(token, '?search=karim').expect(200)).body.total).toBe(1);
    expect((await get(token, '?from=2026-12-05').expect(200)).body.items.map((v: { name: string }) => v.name)).toEqual(['B Store']);
    expect((await get(token, '?to=2026-12-02').expect(200)).body.items.map((v: { name: string }) => v.name)).toEqual(['A Store']);
  });

  it('checks the body', async () => {
    const { token } = await openShop(t.app);
    await post(token, body({ name: ' ' })).expect(400);
    await post(token, body({ visitDate: 'soon' })).expect(400);
    await post(token, body({ mobile: 'abc' })).expect(400);
    await post(token, body({ followUp: 'soon' })).expect(400);
  });

  it('changes a visit and deletes it', async () => {
    const { token } = await openShop(t.app);
    const a = (await post(token, body()).expect(201)).body;
    const changed = (await request(t.app).patch(`/api/shop-visits/${a.id}`).set(bearer(token)).send({ remarks: 'Promised a reorder' }).expect(200)).body;
    expect(changed).toMatchObject({ name: 'Rahim Store', remarks: 'Promised a reorder' });
    await request(t.app).delete(`/api/shop-visits/${a.id}`).set(bearer(token)).expect(204);
    expect((await get(token).expect(200)).body.total).toBe(0);
  });

  it('404s a visit that is not there or belongs to another shop', async () => {
    const one = await openShop(t.app);
    const two = await openShop(t.app, { email: 'karim@example.com', shopCode: 'karim-store', shopName: 'Karim' });
    const a = (await post(one.token, body()).expect(201)).body;
    await request(t.app).patch(`/api/shop-visits/${a.id}`).set(bearer(two.token)).send({ remarks: 'x' }).expect(404);
    await request(t.app).delete(`/api/shop-visits/${a.id}`).set(bearer(two.token)).expect(404);
    await request(t.app).delete(`/api/shop-visits/00000000-0000-4000-8000-000000000000`).set(bearer(one.token)).expect(404);
  });

  it('a cashier may read and write; each shop keeps its own visits', async () => {
    const { token, tenantId } = await openShop(t.app);
    const cashier = await addPerson(t.app, t.db, tenantId, 'cashier');
    await post(cashier, body({ name: 'By cashier' })).expect(201);
    expect((await get(cashier).expect(200)).body.total).toBe(1);
  });
});
