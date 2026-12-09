import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createBlobStorage } from '../../../src/lib/storage';
import { addPerson, bearer, makeGroups, makeProduct, openShop, productBody } from '../../items-helpers';
import { startTestApp } from '../../setup';

const t = startTestApp();
beforeEach(async () => {
  await t.reset();
  t.pictures.saved.length = 0;
  t.pictures.removed.length = 0;
});
afterAll(() => t.close());

const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(20)]);
const upload = (token: string, bytes: Buffer, type = 'image/png') => request(t.app).post('/api/files/images').set(bearer(token)).set('Content-Type', type).send(bytes);

describe('pictures', () => {
  it("saves a picture in the shop's own folder", async () => {
    const { token, tenantId } = await openShop(t.app);
    const res = await upload(token, PNG).expect(201);
    expect(res.body.url).toMatch(new RegExp(`/shops/${tenantId}/[0-9a-f-]+\\.png$`));
  });

  it('refuses what is not a picture, or is too big', async () => {
    const { token } = await openShop(t.app);
    await upload(token, Buffer.from('<script>alert(1)</script>')).expect(400);
    await upload(token, PNG, 'text/html').expect(400);
    await upload(token, Buffer.concat([PNG, Buffer.alloc(5 * 1024 * 1024)])).expect(413);
    expect(t.pictures.saved).toHaveLength(0);
  });

  it('is closed to a cashier and to strangers', async () => {
    const { tenantId } = await openShop(t.app);
    await upload(await addPerson(t.app, t.db, tenantId, 'cashier'), PNG).expect(403);
    await request(t.app).post('/api/files/images').set('Content-Type', 'image/png').send(PNG).expect(401);
  });

  it('puts the picture on an item and deletes the old one when it changes', async () => {
    const { token } = await openShop(t.app);
    const groups = await makeGroups(t.app, token);
    const first = (await upload(token, PNG).expect(201)).body.url as string;
    const second = (await upload(token, PNG).expect(201)).body.url as string;
    const item = await makeProduct(t.app, token, groups, { imageUrl: first });
    const { code: _code, ...body } = productBody(groups, { imageUrl: first });
    const patch = (imageUrl: string) => request(t.app).patch(`/api/products/${item.id}`).set(bearer(token)).send({ ...body, imageUrl });

    expect((await patch(first).expect(200)).body.imageUrl).toBe(first);
    expect(t.pictures.removed).toEqual([]);
    await patch(second).expect(200);
    await patch('').expect(200);
    expect(t.pictures.removed).toEqual([first, second]);
  });

  it("will not take another shop's picture or an outside address", async () => {
    const a = await openShop(t.app);
    const theirs = (await upload(a.token, PNG).expect(201)).body.url as string;
    const b = await openShop(t.app, { email: 'karim@example.com', shopCode: 'karim-store', shopName: 'Karim' });
    const groups = await makeGroups(t.app, b.token);
    for (const imageUrl of [theirs, 'https://evil.example.com/x.png', 'javascript:alert(1)']) {
      await request(t.app).post('/api/products').set(bearer(b.token)).send(productBody(groups, { imageUrl })).expect(400);
    }
  });

  it('says so when storage is not set up', async () => {
    await expect(createBlobStorage(false).save('x.png', PNG, 'image/png')).rejects.toMatchObject({ status: 503, code: 'storage_not_set_up' });
  });
});
