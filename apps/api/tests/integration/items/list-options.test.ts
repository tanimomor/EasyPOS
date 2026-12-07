import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { addPerson, bearer, openShop } from '../../items-helpers';
import { startTestApp } from '../../setup';

const t = startTestApp();
beforeEach(() => t.reset());
afterAll(() => t.close());

const add = (token: string, body: Record<string, unknown>) => request(t.app).post('/api/settings/list-options').set(bearer(token)).send(body);
const list = (token: string) => request(t.app).get('/api/settings/list-options').set(bearer(token));

describe('drop-down names', () => {
  it('keeps what a shop adds, once per list whatever the letter case', async () => {
    const { token } = await openShop(t.app);
    await add(token, { kind: 'marketer', name: 'Akash' }).expect(201);
    await add(token, { kind: 'marketer', name: 'akash' }).expect(409);
    await add(token, { kind: 'employee', name: 'Akash' }).expect(201);
    await add(token, { kind: 'thana', name: 'Savar', parent: 'Dhaka' }).expect(201);
    expect((await list(token).expect(200)).body.map((o: { name: string }) => o.name)).toEqual(['Akash', 'Akash', 'Savar']);
  });

  it('checks the request', async () => {
    const { token } = await openShop(t.app);
    await add(token, { kind: 'marketer', name: ' ' }).expect(400);
    await add(token, { kind: 'nothing', name: 'x' }).expect(400);
    await add(token, { kind: 'thana', name: 'Savar' }).expect(400);
  });

  it('keeps shops apart, and lets a cashier add one', async () => {
    const a = await openShop(t.app);
    await add(a.token, { kind: 'district', name: 'Comilla' }).expect(201);
    const b = await openShop(t.app, { email: 'karim@example.com', shopCode: 'karim-store', shopName: 'Karim' });
    expect((await list(b.token).expect(200)).body).toEqual([]);
    const cashier = await addPerson(t.app, t.db, a.tenantId, 'cashier');
    await add(cashier, { kind: 'employee', name: 'Rina' }).expect(201);
  });
});
