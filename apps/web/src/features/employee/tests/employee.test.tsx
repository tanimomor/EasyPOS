import { act, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { show } from '@/test/render';
import { attendances, employees, salaryPayments, wagesItems } from '../employee-data';
import { AttendancePage } from '../pages/attendance.page';
import { EmployeeEntryPage } from '../pages/employee-entry.page';
import { EmployeeListPage } from '../pages/employee-list.page';
import { PaymentSalaryPage } from '../pages/payment-salary.page';
import { WagesItemPage } from '../pages/wages-item.page';

const reset = () => {
  localStorage.clear();
  [employees, salaryPayments, attendances, wagesItems].forEach((c) => act(() => c.reset()));
};
beforeEach(reset);

describe('employee screens', () => {
  it('saves an employee and lists it', async () => {
    const user = userEvent.setup();
    const first = show(<EmployeeEntryPage />);
    await user.type(screen.getByLabelText(/^employee name/i), 'Nipun');
    await user.type(screen.getByLabelText(/working hours/i), '8');
    await user.type(screen.getByLabelText(/present salary/i), '18000');
    await user.click(screen.getByRole('button', { name: /^submit$/i }));
    expect(await screen.findByText(/employee emp-.* saved/i)).toBeInTheDocument();
    expect(employees.all()).toHaveLength(1);
    first.unmount();
    show(<EmployeeListPage />);
    expect(screen.getByText('Nipun')).toBeInTheDocument();
  });

  it('asks for the required fields', async () => {
    const user = userEvent.setup();
    show(<EmployeeEntryPage />);
    await user.click(screen.getByRole('button', { name: /^submit$/i }));
    expect(await screen.findByText(/employee name is required/i)).toBeInTheDocument();
    expect(employees.all()).toHaveLength(0);
  });

  it('pays a salary to a saved employee and refuses zero', async () => {
    act(() => {
      employees.useRows.getState().add({ ref: 'EMP-1', name: 'Robin', mobile: '017', presentAddress: 'Feni', active: true, opening: 0 } as never);
    });
    const user = userEvent.setup();
    show(<PaymentSalaryPage />);
    await user.selectOptions(screen.getByLabelText(/search employee/i), employees.all()[0]!.id);
    await user.click(screen.getByRole('button', { name: /^submit$/i }));
    expect(await screen.findByText(/amount is required/i)).toBeInTheDocument();
    await user.type(screen.getByLabelText(/^amount/i), '10000');
    await user.click(screen.getByRole('button', { name: /^submit$/i }));
    expect(salaryPayments.all()).toHaveLength(1);
    expect(salaryPayments.all()[0]).toMatchObject({ employeeName: 'Robin', amount: 10000 });
  });

  it('takes attendance and counts it', async () => {
    act(() => {
      employees.useRows.getState().add({ ref: 'EMP-1', name: 'Robin', mobile: '017', active: true } as never);
      employees.useRows.getState().add({ ref: 'EMP-2', name: 'Nipun', mobile: '018', active: true } as never);
    });
    const user = userEvent.setup();
    show(<AttendancePage />);
    await user.click(screen.getByRole('button', { name: /load employees/i }));
    await user.click(screen.getByRole('button', { name: /all present/i }));
    expect(screen.getByText(/present: 2/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Absent Robin' }));
    expect(screen.getByText(/present: 1 \| absent: 1/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /save attendance/i }));
    expect(attendances.all()).toHaveLength(1);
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
    const { HrDashboardPage } = await import('../pages/hr-dashboard.page');
    const today = new Date().toISOString().slice(0, 10);
    act(() => {
      const a = employees.useRows.getState().add({ ref: 'EMP-1', name: 'Robin', mobile: '017', active: true } as never);
      const b = employees.useRows.getState().add({ ref: 'EMP-2', name: 'Nipun', mobile: '018', active: true } as never);
      attendances.useRows.getState().add({ date: today, marks: { [a.id]: 'P', [b.id]: 'A' } });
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
