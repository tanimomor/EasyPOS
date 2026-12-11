import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { addPerson, bearer, openShop } from '../../items-helpers';
import { startTestApp } from '../../setup';

const t = startTestApp();
beforeEach(() => t.reset());
afterAll(() => t.close());

const body = (over: Record<string, unknown> = {}) => ({ subject: 'Cannot print invoices', description: 'The printer shows a blank page.', ...over });
const post = (token: string, data: Record<string, unknown>) => request(t.app).post('/api/tickets').set(bearer(token)).send(data);
const get = (token: string, path = '') => request(t.app).get(`/api/tickets${path}`).set(bearer(token));

describe('tickets', () => {
  it('needs a sign-in', async () => {
    await request(t.app).get('/api/tickets').expect(401);
  });

  it('numbers each ticket and defaults the category, status and replied', async () => {
    const { token, user } = await openShop(t.app);
    const a = (await post(token, body()).expect(201)).body;
    expect(a).toMatchObject({ ticketId: 'TI-00001', category: 'Other', status: 'Open', replied: false, attachments: [], entry: user.name });
    const b = (await post(token, body()).expect(201)).body;
    expect(b.ticketId).toBe('TI-00002');
  });

  it('requires a subject and a description', async () => {
    const { token } = await openShop(t.app);
    await post(token, body({ subject: ' ' })).expect(400);
    await post(token, body({ description: ' ' })).expect(400);
  });

  it('rejects more than 5 attachments', async () => {
    const { token } = await openShop(t.app);
    const urls = Array.from({ length: 6 }, (_, i) => `https://files.example.com/${i}.png`);
    await post(token, body({ attachments: urls })).expect(400);
  });

  it('changes a ticket: closes it and marks it replied', async () => {
    const { token } = await openShop(t.app);
    const a = (await post(token, body()).expect(201)).body;
    const changed = (await request(t.app).patch(`/api/tickets/${a.id}`).set(bearer(token)).send({ status: 'Closed', replied: true }).expect(200)).body;
    expect(changed).toMatchObject({ status: 'Closed', replied: true });
  });

  it('lists newest first and searches', async () => {
    const { token } = await openShop(t.app);
    await post(token, body({ subject: 'Printer issue' })).expect(201);
    await post(token, body({ subject: 'Billing question', description: 'My invoice total looks wrong.' })).expect(201);
    const all = (await get(token).expect(200)).body;
    expect(all.items.map((v: { subject: string }) => v.subject)).toEqual(['Billing question', 'Printer issue']);
    expect((await get(token, '?search=printer').expect(200)).body.total).toBe(1);
  });

  it('a cashier may not read or write tickets', async () => {
    const { tenantId } = await openShop(t.app);
    const cashier = await addPerson(t.app, t.db, tenantId, 'cashier');
    await get(cashier).expect(403);
    await post(cashier, body()).expect(403);
  });
});
