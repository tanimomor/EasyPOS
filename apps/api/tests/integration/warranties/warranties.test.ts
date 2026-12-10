import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { bearer, makeGroups, makeProduct, openShop } from '../../items-helpers';
import { startTestApp } from '../../setup';

const t = startTestApp();
beforeEach(() => t.reset());
afterAll(() => t.close());

describe('warranties', () => {
  it('receives a batch sharing one warranty ID, and moves it on step by step', async () => {
    const { token } = await openShop(t.app);
    const groups = await makeGroups(t.app, token);
    const a = await makeProduct(t.app, token, groups);
    const b = await makeProduct(t.app, token, groups, { code: 'I100002', name: 'Second Item' });
    const rows = (await request(t.app).post('/api/warranties').set(bearer(token)).send({ mobile: '01812345678', items: [{ productId: a.id, serial: 'SN-1' }, { productId: b.id, serial: 'SN-2' }] }).expect(201)).body;
    expect(rows).toHaveLength(2);
    expect(rows[0].wid).toBe(rows[1].wid);
    expect(rows[0]).toMatchObject({ status: 'Pending', itemCode: a.code, serial: 'SN-1' });

    const sent = (await request(t.app).patch(`/api/warranties/${rows[0].id}`).set(bearer(token)).send({ status: 'Sent', supplier: 'ABC House', sentDate: '2026-12-08 10:00' }).expect(200)).body;
    expect(sent).toMatchObject({ status: 'Sent', supplier: 'ABC House' });

    const list = (await request(t.app).get('/api/warranties?status=Sent').set(bearer(token)).expect(200)).body;
    expect(list.total).toBe(1);
  });

  it('checks the body and a missing item', async () => {
    const { token } = await openShop(t.app);
    await request(t.app).post('/api/warranties').set(bearer(token)).send({ mobile: '01812345678', items: [] }).expect(400);
    await request(t.app).post('/api/warranties').set(bearer(token)).send({ mobile: '01812345678', items: [{ productId: '00000000-0000-4000-8000-000000000000', serial: 'SN-1' }] }).expect(404);
  });
});
