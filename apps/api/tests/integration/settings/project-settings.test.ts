import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { addPerson, bearer, openShop } from '../../items-helpers';
import { startTestApp } from '../../setup';

const t = startTestApp();
beforeEach(() => t.reset());
afterAll(() => t.close());

const get = (token: string) => request(t.app).get('/api/settings/project-settings').set(bearer(token));
const put = (token: string, data: Record<string, unknown>) => request(t.app).put('/api/settings/project-settings').set(bearer(token)).send(data);

describe('project settings', () => {
  it('starts from defaults', async () => {
    const { token } = await openShop(t.app);
    const body = (await get(token).expect(200)).body;
    expect(body).toMatchObject({ changeActiveStatus: true, dealerMode: false, openingTime: '10:00 AM', closingTime: '08:00 PM' });
  });

  it('saves toggles and working hours, and keeps them on the next read', async () => {
    const { token } = await openShop(t.app);
    const full = (await get(token).expect(200)).body;
    await put(token, { ...full, dealerMode: true, govTax: true, openingTime: '09:00 AM', closingTime: '09:00 PM' }).expect(200);
    const second = (await get(token).expect(200)).body;
    expect(second).toMatchObject({ dealerMode: true, govTax: true, openingTime: '09:00 AM', closingTime: '09:00 PM' });
  });

  it('is kept per shop, and only an owner may change it', async () => {
    const a = await openShop(t.app);
    const b = await openShop(t.app, { email: 'karim@example.com', shopCode: 'karim-store', shopName: 'Karim' });
    const fullA = (await get(a.token).expect(200)).body;
    await put(a.token, { ...fullA, dealerMode: true }).expect(200);
    expect((await get(b.token).expect(200)).body.dealerMode).toBe(false);

    const cashier = await addPerson(t.app, t.db, a.tenantId, 'cashier');
    await get(cashier).expect(403);
    await put(cashier, fullA).expect(403);
    const manager = await addPerson(t.app, t.db, a.tenantId, 'manager');
    await get(manager).expect(200);
    await put(manager, fullA).expect(403);
  });
});
