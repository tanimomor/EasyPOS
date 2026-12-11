import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { addPerson, bearer, openShop } from '../../items-helpers';
import { startTestApp } from '../../setup';

const t = startTestApp();
beforeEach(() => t.reset());
afterAll(() => t.close());

const employeeBody = (over: Record<string, unknown> = {}) => ({ name: 'Nipun', date: '2026-12-08', birthDate: '1999-01-02', workingHours: 8, salary: 1800000, designation: 'Manager', mobile: '01812345678', openingBalance: 0, ...over });
const makeEmployee = async (token: string, over: Record<string, unknown> = {}) => (await request(t.app).post('/api/employees').set(bearer(token)).send(employeeBody(over)).expect(201)).body;

const body = (over: Record<string, unknown> = {}) => ({ date: '2026-12-11', title: 'Call the supplier', ...over });
const post = (token: string, data: Record<string, unknown>) => request(t.app).post('/api/tasks').set(bearer(token)).send(data);
const get = (token: string, path = '') => request(t.app).get(`/api/tasks${path}`).set(bearer(token));

describe('tasks', () => {
  it('needs a sign-in', async () => {
    await request(t.app).get('/api/tasks').expect(401);
  });

  it('numbers each task and defaults priority, status and completed', async () => {
    const { token, user } = await openShop(t.app);
    const a = (await post(token, body()).expect(201)).body;
    expect(a).toMatchObject({ taskNo: 'TASK-00001', title: 'Call the supplier', priority: 'Normal', status: 'Pending', completed: false, assignedToName: '', entry: user.name });
    const b = (await post(token, body({ title: 'Second task' })).expect(201)).body;
    expect(b.taskNo).toBe('TASK-00002');
  });

  it('requires a task name', async () => {
    const { token } = await openShop(t.app);
    await post(token, body({ title: ' ' })).expect(400);
  });

  it('copies the assignee name from the employee, not from the screen', async () => {
    const { token } = await openShop(t.app);
    const emp = await makeEmployee(token);
    const a = (await post(token, body({ assignedToId: emp.id })).expect(201)).body;
    expect(a.assignedToName).toBe('Nipun');
  });

  it('marks a task reminded once the remind date has come, unless it is already completed', async () => {
    const { token } = await openShop(t.app);
    const soon = (await post(token, body({ remindDate: '2020-01-01' })).expect(201)).body;
    expect(soon.reminded).toBe(true);
    const future = (await post(token, body({ remindDate: '2099-01-01' })).expect(201)).body;
    expect(future.reminded).toBe(false);
    const done = (await post(token, body({ remindDate: '2020-01-01', completed: true })).expect(201)).body;
    expect(done.reminded).toBe(false);
  });

  it('changes a task: status, completed, and reassigns it', async () => {
    const { token } = await openShop(t.app);
    const emp = await makeEmployee(token);
    const a = (await post(token, body()).expect(201)).body;
    const changed = (await request(t.app).patch(`/api/tasks/${a.id}`).set(bearer(token)).send({ status: 'Completed', completed: true, assignedToId: emp.id }).expect(200)).body;
    expect(changed).toMatchObject({ status: 'Completed', completed: true, assignedToName: 'Nipun' });
  });

  it('lists newest date first, searches, and filters by date', async () => {
    const { token } = await openShop(t.app);
    await post(token, body({ date: '2026-12-01', title: 'Old task' })).expect(201);
    await post(token, body({ date: '2026-12-09', title: 'New task' })).expect(201);
    const all = (await get(token).expect(200)).body;
    expect(all.items.map((v: { title: string }) => v.title)).toEqual(['New task', 'Old task']);
    expect((await get(token, '?search=new').expect(200)).body.total).toBe(1);
    expect((await get(token, '?from=2026-12-05').expect(200)).body.items.map((v: { title: string }) => v.title)).toEqual(['New task']);
  });

  it('a cashier may not read or write tasks', async () => {
    const { tenantId } = await openShop(t.app);
    const cashier = await addPerson(t.app, t.db, tenantId, 'cashier');
    await get(cashier).expect(403);
    await post(cashier, body()).expect(403);
  });
});
