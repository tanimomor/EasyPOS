import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { addPerson, bearer, openShop } from '../../items-helpers';
import { startTestApp } from '../../setup';

const t = startTestApp();
beforeEach(() => t.reset());
afterAll(() => t.close());

const body = (over: Record<string, unknown> = {}) => ({ title: 'Office', ...over });
const post = (token: string, data: Record<string, unknown>) => request(t.app).post('/api/notes').set(bearer(token)).send(data);
const get = (token: string, path = '') => request(t.app).get(`/api/notes${path}`).set(bearer(token));

describe('notes', () => {
  it('needs a sign-in', async () => {
    await request(t.app).get('/api/notes').expect(401);
  });

  it('creates a note with blank defaults', async () => {
    const { token } = await openShop(t.app);
    const a = (await post(token, body()).expect(201)).body;
    expect(a).toMatchObject({ title: 'Office', body: '', pinned: false, archived: false, trashed: false });
  });

  it('requires a title', async () => {
    const { token } = await openShop(t.app);
    await post(token, body({ title: ' ' })).expect(400);
  });

  it('lists pinned notes first', async () => {
    const { token } = await openShop(t.app);
    await post(token, body({ title: 'Plain' })).expect(201);
    await post(token, body({ title: 'Pinned', pinned: true })).expect(201);
    const all = (await get(token).expect(200)).body;
    expect(all.items.map((n: { title: string }) => n.title)).toEqual(['Pinned', 'Plain']);
  });

  it('changes a note (pin, archive, trash) and deletes it', async () => {
    const { token } = await openShop(t.app);
    const a = (await post(token, body()).expect(201)).body;
    const pinned = (await request(t.app).patch(`/api/notes/${a.id}`).set(bearer(token)).send({ pinned: true }).expect(200)).body;
    expect(pinned.pinned).toBe(true);
    const trashed = (await request(t.app).patch(`/api/notes/${a.id}`).set(bearer(token)).send({ trashed: true }).expect(200)).body;
    expect(trashed.trashed).toBe(true);
    await request(t.app).delete(`/api/notes/${a.id}`).set(bearer(token)).expect(204);
    expect((await get(token).expect(200)).body.total).toBe(0);
  });

  it('404s a note that is not there or belongs to another shop', async () => {
    const one = await openShop(t.app);
    const two = await openShop(t.app, { email: 'karim@example.com', shopCode: 'karim-store', shopName: 'Karim' });
    const a = (await post(one.token, body()).expect(201)).body;
    await request(t.app).patch(`/api/notes/${a.id}`).set(bearer(two.token)).send({ pinned: true }).expect(404);
    await request(t.app).delete(`/api/notes/${a.id}`).set(bearer(two.token)).expect(404);
  });

  it('a cashier may not read or write notes', async () => {
    const { tenantId } = await openShop(t.app);
    const cashier = await addPerson(t.app, t.db, tenantId, 'cashier');
    await get(cashier).expect(403);
    await post(cashier, body()).expect(403);
  });
});
