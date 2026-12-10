import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { bearer, openShop } from '../../items-helpers';
import { startTestApp } from '../../setup';

const t = startTestApp();
beforeEach(() => t.reset());
afterAll(() => t.close());

const coupon = (over: Record<string, unknown> = {}) => ({ name: 'Summer Sale', code: 'SUMMER10', type: 'Percent', discount: 10, start: '2026-12-01', end: '2026-12-31', ...over });
const giftCard = (over: Record<string, unknown> = {}) => ({ cardNo: 'GC-2026-0001', customer: 'Kasem', issued: '2026-12-08', expiry: '2027-06-08', amount: 50000, ...over });

describe('coupons', () => {
  it('saves a coupon and refuses a code already used', async () => {
    const { token } = await openShop(t.app);
    const a = (await request(t.app).post('/api/coupons').set(bearer(token)).send(coupon()).expect(201)).body;
    expect(a).toMatchObject({ name: 'Summer Sale', code: 'SUMMER10', used: 0, active: true });
    expect((await request(t.app).post('/api/coupons').set(bearer(token)).send(coupon({ name: 'Other' })).expect(409)).body.error.code).toBe('code_taken');
    const changed = (await request(t.app).patch(`/api/coupons/${a.id}`).set(bearer(token)).send({ active: false }).expect(200)).body;
    // A change that leaves a field out must keep it, not reset it to its default.
    expect(changed).toMatchObject({ active: false, code: 'SUMMER10', discount: 10, usageLimit: null });
  });

  it('a percent discount cannot be more than 100, and the end date must not be before the start', async () => {
    const { token } = await openShop(t.app);
    await request(t.app).post('/api/coupons').set(bearer(token)).send(coupon({ discount: 101 })).expect(400);
    await request(t.app).post('/api/coupons').set(bearer(token)).send(coupon({ end: '2026-11-01' })).expect(400);
  });
});

describe('gift cards', () => {
  it('saves a gift card and refuses a card number already used', async () => {
    const { token } = await openShop(t.app);
    const a = (await request(t.app).post('/api/gift-cards').set(bearer(token)).send(giftCard()).expect(201)).body;
    expect(a).toMatchObject({ cardNo: 'GC-2026-0001', customer: 'Kasem', amount: 50000 });
    expect((await request(t.app).post('/api/gift-cards').set(bearer(token)).send(giftCard({ customer: 'Robin' })).expect(409)).body.error.code).toBe('card_no_taken');
  });

  it('keeps each shop to its own', async () => {
    const one = await openShop(t.app);
    const two = await openShop(t.app, { email: 'karim@example.com', shopCode: 'karim-store', shopName: 'Karim' });
    await request(t.app).post('/api/gift-cards').set(bearer(one.token)).send(giftCard()).expect(201);
    expect((await request(t.app).get('/api/gift-cards').set(bearer(two.token)).expect(200)).body.total).toBe(0);
  });
});
