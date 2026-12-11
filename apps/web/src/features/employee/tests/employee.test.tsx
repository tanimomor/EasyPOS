import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { installFakeApi, type FakeApi } from '@/test/fake-api';
import { show } from '@/test/render';
import { isoDate } from '@/shared/lib/format';
import type { Employee } from '../employee-data';
import { attendances, salaryPayments, wagesItems } from '../employee-data';
import { resetEmployeesStore, useEmployeesStore } from '../employees-store';
import { AttendancePage } from '../pages/attendance.page';
import { EmployeeEntryPage } from '../pages/employee-entry.page';
import { EmployeeListPage } from '../pages/employee-list.page';
import { HrDashboardPage } from '../pages/hr-dashboard.page';
import { PaymentSalaryPage } from '../pages/payment-salary.page';
import { WagesItemPage } from '../pages/wages-item.page';

/** The employees "on the server" for these tests. */
const server: Employee[] = [];
const person = (over: Partial<Employee>): Employee => ({ id: `id-${server.length + 1}`, ref: `EMP-1.${server.length + 1}.1`, name: 'Robin', mobile: '017', active: true, entry: 'Demo', designation: 'Sales Man', presentAddress: 'Feni', opening: 0, date: '2026-12-08', joinDate: '2026-12-01', ...over }) as Employee;

let api: FakeApi;

vi.mock('../employee-api', async (original) => {
  const real = await original<typeof import('../employee-api')>();
  return {
    ...real,
    employeesApi: {
      list: vi.fn(async ({ search = '' }: { search?: string }) => {
        const items = server.filter((e) => `${e.name} ${e.ref}`.toLowerCase().includes(search.toLowerCase()));
        return { items, total: items.length, page: 1, limit: 10, pages: 1 };
      }),
      get: vi.fn(async (id: string) => server.find((e) => e.id === id)!),
      nextCode: vi.fn(async () => `EMP-1.${server.length + 1}.1`),
      create: vi.fn(async (e: Employee) => {
        const made = { ...e, id: `id-${server.length + 1}`, ref: `EMP-1.${server.length + 1}.1`, entry: 'Demo' } as Employee;
        server.push(made);
        api.employees.push({ id: made.id, name: made.name, mobile: made.mobile, address: made.presentAddress });
        return made;
      }),
      update: vi.fn(async (id: string, e: Employee) => Object.assign(server.find((x) => x.id === id)!, e)),
    },
  };
});

import { employeesApi } from '../employee-api';

beforeEach(() => {
  localStorage.clear();
  server.length = 0;
  vi.clearAllMocks();
  api = installFakeApi();
  act(() => {
    resetEmployeesStore();
    [salaryPayments, attendances, wagesItems].forEach((c) => c.reset());
  });
});
afterEach(() => vi.unstubAllGlobals());

const loaded = (...people: Employee[]) => {
  api.employees.push(...people.map((p) => ({ id: p.id, name: p.name, mobile: p.mobile, address: p.presentAddress })));
  act(() => useEmployeesStore.setState({ employees: people, status: 'ready' }));
};

describe('employee screens', () => {
  it('sends a new employee to the server with money in poisha, and shows the ID it was given', async () => {
    const user = userEvent.setup();
    show(<EmployeeEntryPage />);
    await waitFor(() => expect(screen.getByLabelText(/employee id/i)).toHaveValue('EMP-1.1.1'));
    await user.type(screen.getByLabelText(/^employee name/i), 'Nipun');
    await user.type(screen.getByLabelText(/working hours/i), '8');
    await user.type(screen.getByLabelText(/present salary/i), '18000');
    await user.click(screen.getByRole('button', { name: /^submit$/i }));
    expect(await screen.findByText(/nipun added as emp-1\.1\.1/i)).toBeInTheDocument();
    expect(employeesApi.create).toHaveBeenCalledTimes(1);
    const sent = vi.mocked(employeesApi.create).mock.calls[0]![0];
    expect(sent).toMatchObject({ name: 'Nipun', workingHours: 8, salary: 18000, active: true });
  });

  it('asks for the required fields before it asks the server', async () => {
    const user = userEvent.setup();
    show(<EmployeeEntryPage />);
    await user.click(screen.getByRole('button', { name: /^submit$/i }));
    expect(await screen.findByText(/employee name is required/i)).toBeInTheDocument();
    expect(employeesApi.create).not.toHaveBeenCalled();
  });

  it('lists the employees the server has, and opens one for change', async () => {
    server.push(person({ name: 'Nipun', designation: 'Manager' }), person({ name: 'Robin' }));
    const user = userEvent.setup();
    show(<EmployeeListPage />);
    expect(await screen.findByText('Nipun')).toBeInTheDocument();
    expect(screen.getByText('Manager')).toBeInTheDocument();
    await user.type(screen.getByLabelText(/search the table/i), 'robin');
    await waitFor(() => expect(screen.queryByText('Nipun')).not.toBeInTheDocument());
    expect(screen.getByText('Robin')).toBeInTheDocument();
  });

  it('pays a salary to an employee from the server and refuses no amount', async () => {
    loaded(person({ id: 'e1', name: 'Robin' }));
    const user = userEvent.setup();
    show(<PaymentSalaryPage />);
    await user.selectOptions(screen.getByLabelText(/search employee/i), 'e1');
    await user.click(screen.getByRole('button', { name: /^submit$/i }));
    expect(await screen.findByText(/amount is required/i)).toBeInTheDocument();
    await user.type(screen.getByLabelText(/^amount/i), '10000');
    await user.click(screen.getByRole('button', { name: /^submit$/i }));
    expect(salaryPayments.all()[0]).toMatchObject({ employeeName: 'Robin', amount: 10000 });
  });

  it('takes attendance and counts it', async () => {
    loaded(person({ id: 'e1', name: 'Robin' }), person({ id: 'e2', name: 'Nipun' }));
    const user = userEvent.setup();
    show(<AttendancePage />);
    await user.click(screen.getByRole('button', { name: /load employees/i }));
    await user.click(screen.getByRole('button', { name: /all present/i }));
    expect(screen.getByText(/present: 2/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Absent Robin' }));
    expect(screen.getByText(/present: 1 \| absent: 1/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /save attendance/i }));
    expect(Object.values(attendances.all()[0]!.marks).sort()).toEqual(['A', 'P']);
  });

  it('adds a wages item', async () => {
    const user = userEvent.setup();
    show(<WagesItemPage />);
    await user.type(screen.getByLabelText(/item name/i), 'Night shift');
    await user.clear(screen.getByLabelText(/^price/i));
    await user.type(screen.getByLabelText(/^price/i), '500');
    await user.click(screen.getByRole('button', { name: /submit item/i }));
    expect(wagesItems.all()[0]).toMatchObject({ name: 'Night shift', price: 500 });
    expect(within(document.body).getAllByText(/saved/i).length).toBeGreaterThan(0);
  });
});

describe('HR dashboard', () => {
  it('counts today from the saved attendance and finds one employee over a date range', async () => {
    const today = isoDate();
    loaded(person({ id: 'e1', ref: 'EMP-1', name: 'Robin' }), person({ id: 'e2', ref: 'EMP-2', name: 'Nipun' }));
    act(() => {
      attendances.useRows.getState().add({ date: today, marks: { e1: 'P', e2: 'A' } });
    });
    const user = userEvent.setup();
    show(<HrDashboardPage />);
    expect(screen.getByText('Total Employees').parentElement).toHaveTextContent('2');
    expect(screen.getByText('Present Today').parentElement).toHaveTextContent('1');
    expect(screen.getByText('Absent Today').parentElement).toHaveTextContent('1');
    await user.type(screen.getByLabelText('Employee'), 'robin');
    await user.click(screen.getByRole('button', { name: /load report/i }));
    expect(await screen.findByText(/1 present, 0 absent/i)).toBeInTheDocument();
  });
});
