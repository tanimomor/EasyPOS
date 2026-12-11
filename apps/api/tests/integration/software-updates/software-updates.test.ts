import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { addPerson, bearer, openShop } from '../../items-helpers';
import { startTestApp } from '../../setup';

const t = startTestApp();
beforeEach(() => t.reset());
afterAll(() => t.close());

const list = (token: string) => request(t.app).get('/api/software-updates').set(bearer(token));
const summary = (token: string) => request(t.app).get('/api/software-updates/summary').set(bearer(token));
const markRead = (token: string, id: string) => request(t.app).post(`/api/software-updates/${id}/read`).set(bearer(token));
const markAllRead = (token: string) => request(t.app).post('/api/software-updates/read-all').set(bearer(token));

describe('software updates', () => {
  it('needs a sign-in', async () => {
    await request(t.app).get('/api/software-updates').expect(401);
  });

  it('lists the seeded release notes newest first, all unread at first', async () => {
    const { token } = await openShop(t.app);
    const rows = (await list(token).expect(200)).body as { number: number; read: boolean }[];
    expect(rows.length).toBeGreaterThanOrEqual(15);
    expect(rows[0]!.number).toBeGreaterThan(rows[1]!.number);
    expect(rows.every((r) => !r.read)).toBe(true);
    expect((await summary(token).expect(200)).body).toMatchObject({ total: rows.length, read: 0, unread: rows.length });
  });

  it('marks one as read, then it stays read on the next list', async () => {
    const { token } = await openShop(t.app);
    const rows = (await list(token).expect(200)).body as { id: string }[];
    await markRead(token, rows[0]!.id).expect(204);
    const second = (await list(token).expect(200)).body as { id: string; read: boolean }[];
    expect(second.find((r) => r.id === rows[0]!.id)!.read).toBe(true);
    expect((await summary(token).expect(200)).body.read).toBe(1);
  });

  it('404s marking an update that does not exist', async () => {
    const { token } = await openShop(t.app);
    await markRead(token, '00000000-0000-0000-0000-000000000000').expect(404);
  });

  it('dismisses all at once', async () => {
    const { token } = await openShop(t.app);
    await markAllRead(token).expect(204);
    const rows = (await list(token).expect(200)).body as { read: boolean }[];
    expect(rows.every((r) => r.read)).toBe(true);
  });

  it('is read separately per shop, and any role may read it', async () => {
    const a = await openShop(t.app);
    const b = await openShop(t.app, { email: 'karim@example.com', shopCode: 'karim-store', shopName: 'Karim' });
    await markAllRead(a.token).expect(204);
    const bRows = (await list(b.token).expect(200)).body as { read: boolean }[];
    expect(bRows.every((r) => !r.read)).toBe(true);

    const cashier = await addPerson(t.app, t.db, a.tenantId, 'cashier');
    await list(cashier).expect(200);
    await markAllRead(cashier).expect(204);
  });
});
