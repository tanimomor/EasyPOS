import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { addPerson, bearer, openShop } from '../../items-helpers';
import { startTestApp } from '../../setup';

const t = startTestApp();
beforeEach(async () => {
  await t.reset();
  t.pictures.saved.length = 0;
  t.pictures.removed.length = 0;
});
afterAll(() => t.close());

const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(20)]);
const get = (token: string) => request(t.app).get('/api/settings/branch-info').set(bearer(token));
const put = (token: string, data: Record<string, unknown>) => request(t.app).put('/api/settings/branch-info').set(bearer(token)).send(data);
const upload = (token: string) => request(t.app).post('/api/files/images').set(bearer(token)).set('Content-Type', 'image/png').send(PNG);

describe('branch info', () => {
  it('starts from the shop code and name, and the branch ID never changes', async () => {
    const { token } = await openShop(t.app);
    const first = (await get(token).expect(200)).body;
    expect(first).toMatchObject({ branchId: 'SH-RAHIM-STORE', name: 'Rahim Electronics', mobile: '', address: '', logoUrl: '' });
    await put(token, { name: 'Main Branch', mobile: '01812345678', address: 'Dhaka' }).expect(200);
    expect((await get(token).expect(200)).body).toMatchObject({ branchId: 'SH-RAHIM-STORE', name: 'Main Branch', mobile: '01812345678', address: 'Dhaka' });
  });

  it('takes a logo already uploaded to this shop and deletes the old one when it changes', async () => {
    const { token } = await openShop(t.app);
    const first = (await upload(token).expect(201)).body.url as string;
    await put(token, { name: 'X', logoUrl: first }).expect(200);
    expect((await get(token).expect(200)).body.logoUrl).toBe(first);
    const second = (await upload(token).expect(201)).body.url as string;
    await put(token, { name: 'X', logoUrl: second }).expect(200);
    expect(t.pictures.removed).toEqual([first]);
  });

  it('will not take a picture that was not uploaded by this shop', async () => {
    const { token } = await openShop(t.app);
    await put(token, { name: 'X', logoUrl: 'https://test.public.blob.vercel-storage.com/shops/other-tenant/a.png' }).expect(400);
  });

  it('checks the body', async () => {
    const { token } = await openShop(t.app);
    await put(token, { name: ' ' }).expect(400);
    await put(token, { name: 'X', mobile: 'abc' }).expect(400);
  });

  it('is kept per shop, and only an owner or manager may change it', async () => {
    const a = await openShop(t.app);
    const b = await openShop(t.app, { email: 'karim@example.com', shopCode: 'karim-store', shopName: 'Karim' });
    await put(a.token, { name: 'A only' }).expect(200);
    expect((await get(b.token).expect(200)).body.name).toBe('Karim');

    const cashier = await addPerson(t.app, t.db, a.tenantId, 'cashier');
    await get(cashier).expect(403);
    await put(cashier, { name: 'By cashier' }).expect(403);
    const manager = await addPerson(t.app, t.db, a.tenantId, 'manager');
    await get(manager).expect(200);
    await put(manager, { name: 'By manager' }).expect(403);
  });
});
