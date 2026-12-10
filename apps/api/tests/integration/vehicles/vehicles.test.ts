import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { bearer, openShop } from '../../items-helpers';
import { startTestApp } from '../../setup';

const t = startTestApp();
beforeEach(() => t.reset());
afterAll(() => t.close());

const vehicle = async (token: string, over: Record<string, unknown> = {}) =>
  (await request(t.app).post('/api/vehicles').set(bearer(token)).send({ number: 'Dhaka Metro-Cha-11-1111', dailyTarget: 50000, ...over }).expect(201)).body as { id: string; number: string };
const driver = async (token: string, over: Record<string, unknown> = {}) => (await request(t.app).post('/api/drivers').set(bearer(token)).send({ name: 'Robin', ...over }).expect(201)).body as { id: string; name: string };

describe('vehicles and drivers', () => {
  it('refuses two vehicles with the same number', async () => {
    const { token } = await openShop(t.app);
    await vehicle(token);
    await request(t.app).post('/api/vehicles').set(bearer(token)).send({ number: 'Dhaka Metro-Cha-11-1111' }).expect(409);
  });

  it('assigns a driver to a vehicle and can remove either', async () => {
    const { token } = await openShop(t.app);
    const v = await vehicle(token);
    const d = await driver(token);
    const changed = (await request(t.app).patch(`/api/vehicles/${v.id}`).set(bearer(token)).send({ driverId: d.id }).expect(200)).body;
    expect(changed.driverId).toBe(d.id);
    await request(t.app).delete(`/api/drivers/${d.id}`).set(bearer(token)).expect(204);
  });
});

describe('daily collection', () => {
  it('defaults the deposit to the vehicle daily target and the driver to the one assigned', async () => {
    const { token } = await openShop(t.app);
    const d = await driver(token);
    const v = await vehicle(token, { driverId: d.id });
    const c = (await request(t.app).post('/api/vehicle-collections').set(bearer(token)).send({ date: '2026-12-08', vehicleId: v.id }).expect(201)).body;
    expect(c).toMatchObject({ deposit: 50000, vehicle: v.number, driver: d.name });
  });
});

describe('service / expense', () => {
  it('numbers each voucher and can be removed', async () => {
    const { token } = await openShop(t.app);
    const v = await vehicle(token);
    const e = (await request(t.app).post('/api/vehicle-expenses').set(bearer(token)).send({ date: '2026-12-08', vehicleId: v.id, type: 'Engine oil', amount: 150000 }).expect(201)).body;
    expect(e.voucher).toMatch(/^CNGSVC-/);
    await request(t.app).delete(`/api/vehicle-expenses/${e.id}`).set(bearer(token)).expect(204);
  });
});

describe('downtime', () => {
  it('defaults the loss to the daily target times the days down', async () => {
    const { token } = await openShop(t.app);
    const v = await vehicle(token);
    const d = (await request(t.app).post('/api/vehicle-downtimes').set(bearer(token)).send({ vehicleId: v.id, from: '2026-12-01', restarted: '2026-12-03', reason: 'Accident' }).expect(201)).body;
    expect(d.loss).toBe(150000);
  });
});
