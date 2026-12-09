import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { addPerson, bearer, openShop } from '../../items-helpers';
import { startTestApp } from '../../setup';

const t = startTestApp();
beforeEach(() => t.reset());
afterAll(() => t.close());

const second = { email: 'karim@example.com', shopCode: 'karim-store', shopName: 'Karim' };
const month = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Dhaka' }).slice(0, 7).replace('-', '');
const body = (over: Record<string, unknown> = {}) => ({ name: 'Nipun', date: '2026-12-08', birthDate: '1999-01-02', workingHours: 8, salary: 1800000, designation: 'Manager', mobile: '01812345678', ...over });
const post = (token: string, data: Record<string, unknown>) => request(t.app).post('/api/employees').set(bearer(token)).send(data);
const get = (token: string, path = '') => request(t.app).get(`/api/employees${path}`).set(bearer(token));

describe('employees', () => {
  it('needs a sign-in', async () => {
    await request(t.app).get('/api/employees').expect(401);
  });

  it('numbers each employee and keeps money in poisha', async () => {
    const { token, user } = await openShop(t.app);
    expect((await get(token, '/next-code').expect(200)).body.invoiceNo).toBe(`EMP-${month}.1.1`);
    const a = (await post(token, body({ openingBalance: 50000 })).expect(201)).body;
    expect(a).toMatchObject({ code: `EMP-${month}.1.1`, salary: 1800000, openingBalance: 50000, entry: user.name, active: true, autoSalary: false });
    const b = (await post(token, body({ name: 'Robin', designation: 'Sales Man' })).expect(201)).body;
    expect(b.code).toBe(`EMP-${month}.2.1`);
    expect((await get(token, `/${a.id}`).expect(200)).body.name).toBe('Nipun');
  });

  it('lists newest first, searches name, ID, mobile and designation, and filters by active', async () => {
    const { token } = await openShop(t.app);
    await post(token, body()).expect(201);
    await post(token, body({ name: 'Robin', designation: 'Sales Man', mobile: '01640936860' })).expect(201);
    await post(token, body({ name: 'Zubayer', active: false, designation: 'Cleaner' })).expect(201);
    const all = (await get(token).expect(200)).body;
    expect(all.items.map((e: { name: string }) => e.name)).toEqual(['Zubayer', 'Robin', 'Nipun']);
    expect((await get(token, '?search=sales').expect(200)).body.items.map((e: { name: string }) => e.name)).toEqual(['Robin']);
    expect((await get(token, '?search=0164').expect(200)).body.total).toBe(1);
    expect((await get(token, '?search=EMP-').expect(200)).body.total).toBe(3);
    expect((await get(token, '?active=false').expect(200)).body.items).toHaveLength(1);
    expect((await get(token, '?search=%25').expect(200)).body.total).toBe(0);
  });

  it('checks the body', async () => {
    const { token } = await openShop(t.app);
    const bad = async (over: Record<string, unknown>, field: string) => {
      const res = await post(token, body(over)).expect(400);
      expect(JSON.stringify(res.body.error.details)).toContain(field);
    };
    await bad({ name: '  ' }, 'name');
    await bad({ salary: 0 }, 'salary');
    await bad({ salary: 12.5 }, 'salary');
    await bad({ workingHours: 0 }, 'workingHours');
    await bad({ workingHours: 30 }, 'workingHours');
    await bad({ birthDate: 'soon' }, 'birthDate');
    await bad({ mobile: 'abc' }, 'mobile');
    await bad({ email: 'nope' }, 'email');
    await bad({ joinDate: '2026-12-10', endDate: '2026-12-01' }, 'endDate');
  });

  it('changes some fields and never the ID, and refuses an end date before the join date', async () => {
    const { token } = await openShop(t.app);
    const a = (await post(token, body({ joinDate: '2026-12-01' })).expect(201)).body;
    const ok = await request(t.app).patch(`/api/employees/${a.id}`).set(bearer(token)).send({ designation: 'Director', salary: 2000000, active: false, code: 'HACK' }).expect(200);
    expect(ok.body).toMatchObject({ designation: 'Director', salary: 2000000, active: false, code: a.code, name: 'Nipun' });
    await request(t.app).patch(`/api/employees/${a.id}`).set(bearer(token)).send({ endDate: '2026-11-30' }).expect(400);
    await request(t.app).patch(`/api/employees/${a.id}`).set(bearer(token)).send({ salary: -5 }).expect(400);
  });

  it('keeps each shop to its own employees', async () => {
    const one = await openShop(t.app);
    const two = await openShop(t.app, second);
    const mine = (await post(one.token, body()).expect(201)).body;
    expect((await get(two.token).expect(200)).body.total).toBe(0);
    await get(two.token, `/${mine.id}`).expect(404);
    await request(t.app).patch(`/api/employees/${mine.id}`).set(bearer(two.token)).send({ name: 'Stolen' }).expect(404);
    // the other shop's numbering starts again
    expect((await post(two.token, body()).expect(201)).body.code).toBe(`EMP-${month}.1.1`);
  });

  it('a cashier may not read or write employees; a manager may', async () => {
    const { token, tenantId } = await openShop(t.app);
    const cashier = await addPerson(t.app, t.db, tenantId, 'cashier');
    await get(cashier).expect(403);
    await post(cashier, body()).expect(403);
    const emp = (await post(token, body()).expect(201)).body;
    await get(cashier, `/${emp.id}`).expect(403);
    await request(t.app).patch(`/api/employees/${emp.id}`).set(bearer(cashier)).send({ name: 'X' }).expect(403);
    const manager = await addPerson(t.app, t.db, tenantId, 'manager');
    await get(manager).expect(200);
    await post(manager, body({ name: 'By manager' })).expect(201);
  });
});

describe('a change keeps what it does not mention', () => {
  it('leaves every other field as it was', async () => {
    const { token } = await openShop(t.app);
    const a = (await post(token, body({ district: 'Feni', fatherName: 'Karim', conveyance: 20000, active: true, autoSalary: true })).expect(201)).body;
    const changed = (await request(t.app).patch(`/api/employees/${a.id}`).set(bearer(token)).send({ designation: 'Director' }).expect(200)).body;
    expect(changed).toMatchObject({ designation: 'Director', district: 'Feni', fatherName: 'Karim', conveyance: 20000, active: true, autoSalary: true, mobile: '01812345678' });
  });
});
