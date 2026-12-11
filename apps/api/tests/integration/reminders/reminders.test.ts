import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { addPerson, bearer, openShop } from '../../items-helpers';
import { startTestApp } from '../../setup';

const t = startTestApp();
beforeEach(() => t.reset());
afterAll(() => t.close());

const body = (over: Record<string, unknown> = {}) => ({ date: '2026-12-11', remarks: 'Collect the due payment', ...over });
const post = (token: string, data: Record<string, unknown>) => request(t.app).post('/api/reminders').set(bearer(token)).send(data);
const get = (token: string, path = '') => request(t.app).get(`/api/reminders${path}`).set(bearer(token));

describe('reminders', () => {
  it('needs a sign-in', async () => {
    await request(t.app).get('/api/reminders').expect(401);
  });

  it('numbers each reminder, defaults the type, and works out the weekday from the date', async () => {
    const { token, user } = await openShop(t.app);
    const a = (await post(token, body()).expect(201)).body;
    expect(a).toMatchObject({ invoiceNo: 'REM-00001', reminderType: 'Once', finished: false, amount: 0, day: 'Friday', entry: user.name });
    const b = (await post(token, body()).expect(201)).body;
    expect(b.invoiceNo).toBe('REM-00002');
  });

  it('requires remarks', async () => {
    const { token } = await openShop(t.app);
    await post(token, body({ remarks: ' ' })).expect(400);
  });

  it('changes a reminder: marks it finished', async () => {
    const { token } = await openShop(t.app);
    const a = (await post(token, body()).expect(201)).body;
    const changed = (await request(t.app).patch(`/api/reminders/${a.id}`).set(bearer(token)).send({ finished: true }).expect(200)).body;
    expect(changed.finished).toBe(true);
  });

  it('lists newest date first, searches, and filters by date', async () => {
    const { token } = await openShop(t.app);
    await post(token, body({ date: '2026-12-01', name: 'Karim' })).expect(201);
    await post(token, body({ date: '2026-12-09', name: 'Rahim' })).expect(201);
    const all = (await get(token).expect(200)).body;
    expect(all.items.map((r: { name: string }) => r.name)).toEqual(['Rahim', 'Karim']);
    expect((await get(token, '?search=rahim').expect(200)).body.total).toBe(1);
    expect((await get(token, '?from=2026-12-05').expect(200)).body.items.map((r: { name: string }) => r.name)).toEqual(['Rahim']);
  });

  it('a cashier may not read or write reminders', async () => {
    const { tenantId } = await openShop(t.app);
    const cashier = await addPerson(t.app, t.db, tenantId, 'cashier');
    await get(cashier).expect(403);
    await post(cashier, body()).expect(403);
  });
});
