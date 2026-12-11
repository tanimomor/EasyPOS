import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { addPerson, bearer, openShop } from '../../items-helpers';
import { startTestApp } from '../../setup';

const t = startTestApp();
beforeEach(() => t.reset());
afterAll(() => t.close());

const employeeBody = (over: Record<string, unknown> = {}) => ({ name: 'Nipun', date: '2026-12-08', birthDate: '1999-01-02', workingHours: 8, salary: 1800000, designation: 'Manager', mobile: '01812345678', openingBalance: 50000, ...over });
const makeEmployee = async (token: string, over: Record<string, unknown> = {}) => (await request(t.app).post('/api/employees').set(bearer(token)).send(employeeBody(over)).expect(201)).body;

describe('wages items', () => {
  it('numbers each item and lets it be changed', async () => {
    const { token } = await openShop(t.app);
    const item = (await request(t.app).post('/api/wages-items').set(bearer(token)).send({ name: 'Loading', price: 5000 }).expect(201)).body;
    expect(item).toMatchObject({ code: 'WI00001', name: 'Loading', price: 5000, active: true });
    const changed = (await request(t.app).patch(`/api/wages-items/${item.id}`).set(bearer(token)).send({ price: 6000 }).expect(200)).body;
    expect(changed.price).toBe(6000);
  });
});

describe('honoraria', () => {
  it('works out each line amount and the total from qty and price, never from the screen', async () => {
    const { token } = await openShop(t.app);
    const emp = await makeEmployee(token);
    const row = (
      await request(t.app)
        .post('/api/honoraria')
        .set(bearer(token))
        .send({ date: '2026-12-08', employeeId: emp.id, remarks: 'Extra load', lines: [{ itemId: 'WI00001', name: 'Loading', qty: 3, price: 5000 }] })
        .expect(201)
    ).body;
    expect(row).toMatchObject({ invoice: 'WG00001', employeeName: 'Nipun', total: 15000, lines: [{ amount: 15000 }] });
    const changed = (await request(t.app).patch(`/api/honoraria/${row.id}`).set(bearer(token)).send({ lines: [{ itemId: 'WI00001', name: 'Loading', qty: 2, price: 5000 }] }).expect(200)).body;
    expect(changed.total).toBe(10000);
  });

  it('a cashier may not use it', async () => {
    const { token, tenantId } = await openShop(t.app);
    const cashier = await addPerson(t.app, t.db, tenantId, 'cashier');
    await request(t.app).get('/api/honoraria').set(bearer(cashier)).expect(403);
  });
});

describe('salary settings', () => {
  it('works out the total and the grand total, not from the screen', async () => {
    const { token } = await openShop(t.app);
    const emp = await makeEmployee(token);
    const row = (
      await request(t.app)
        .post('/api/salary-settings')
        .set(bearer(token))
        .send({ date: '2026-12-08', month: 'December', employeeId: emp.id, basic: 1800000, overTime: 2, overTimeAmount: 20000, absent: 1, absentAmount: 30000 })
        .expect(201)
    ).body;
    expect(row).toMatchObject({ employeeName: 'Nipun', designation: 'Manager', totalSalary: 1820000, grandTotal: 1790000 });
  });

  it('needs an employee unless it applies to all', async () => {
    const { token } = await openShop(t.app);
    await request(t.app).post('/api/salary-settings').set(bearer(token)).send({ date: '2026-12-08', month: 'December' }).expect(400);
    await request(t.app).post('/api/salary-settings').set(bearer(token)).send({ date: '2026-12-08', month: 'December', all: true }).expect(201);
  });
});

describe('salary payments', () => {
  it('numbers each payment and fills the employee details in from the employee', async () => {
    const { token } = await openShop(t.app);
    const emp = await makeEmployee(token);
    const row = (await request(t.app).post('/api/salary-payments').set(bearer(token)).send({ date: '2026-12-08', employeeId: emp.id, amount: 20000, payMode: 'bKash' }).expect(201)).body;
    expect(row).toMatchObject({ invoice: 'EP00001', employeeName: 'Nipun', mobile: '01812345678', amount: 20000, payMode: 'bKash' });
  });

  it('rejects an amount of zero', async () => {
    const { token } = await openShop(t.app);
    const emp = await makeEmployee(token);
    await request(t.app).post('/api/salary-payments').set(bearer(token)).send({ date: '2026-12-08', employeeId: emp.id, amount: 0 }).expect(400);
  });
});

describe('attendance', () => {
  it('keeps one row per date: a second save for the same date replaces the marks instead of adding another', async () => {
    const { token } = await openShop(t.app);
    const emp = await makeEmployee(token);
    const first = (await request(t.app).post('/api/attendance').set(bearer(token)).send({ date: '2026-12-08', marks: { [emp.id]: 'P' } }).expect(201)).body;
    const second = (await request(t.app).post('/api/attendance').set(bearer(token)).send({ date: '2026-12-08', marks: { [emp.id]: 'A' } }).expect(201)).body;
    expect(second.id).toBe(first.id);
    expect(second.marks).toEqual({ [emp.id]: 'A' });
    const list = (await request(t.app).get('/api/attendance').set(bearer(token)).expect(200)).body;
    expect(list.items).toHaveLength(1);
  });
});

describe('sr commissions', () => {
  it('lists empty: there is no entry screen for it yet', async () => {
    const { token } = await openShop(t.app);
    const list = (await request(t.app).get('/api/sr-commissions').set(bearer(token)).expect(200)).body;
    expect(list.items).toEqual([]);
  });
});
