import { act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { installFakeApi, type FakeApi } from '@/test/fake-api';
import { show } from '@/test/render';
import { reminders } from '../reminders-data';
import { ReminderListPage, ReminderPage } from '../pages/reminder.pages';

let api: FakeApi;
beforeEach(() => {
  localStorage.clear();
  api = installFakeApi();
  act(() => reminders.reset());
});
afterEach(() => vi.unstubAllGlobals());

describe('reminder entry and list', () => {
  it('saves a reminder with its defaults, and it shows in the list', async () => {
    const user = userEvent.setup();
    const first = show(<ReminderPage />);
    await user.type(screen.getByLabelText(/remarks/i), 'Collect the due payment');
    await user.click(screen.getByRole('button', { name: /^submit$/i }));
    expect(reminders.all()[0]).toMatchObject({ remarks: 'Collect the due payment', reminderType: 'Once', finished: false, amount: 0 });
    first.unmount();

    show(<ReminderListPage />);
    expect(await screen.findByText('Collect the due payment')).toBeInTheDocument();
    expect(screen.getByText('Once')).toBeInTheDocument();
  });

  it('requires remarks', async () => {
    const user = userEvent.setup();
    show(<ReminderPage />);
    await user.click(screen.getByRole('button', { name: /^submit$/i }));
    expect(await screen.findByText(/remarks is required/i)).toBeInTheDocument();
  });

  it('filters the list by search', async () => {
    const user = userEvent.setup();
    api.reminders.push(
      { id: 'r1', invoiceNo: 'REM-00001', date: '2026-12-01', day: 'Tuesday', reminderType: 'Once', type: '', name: 'Karim', mobile: '', address: '', amount: 0, remarks: 'Call Karim', finished: false, entry: 'Demo', createdAt: '' },
      { id: 'r2', invoiceNo: 'REM-00002', date: '2026-12-02', day: 'Wednesday', reminderType: 'Once', type: '', name: 'Rahim', mobile: '', address: '', amount: 0, remarks: 'Call Rahim', finished: false, entry: 'Demo', createdAt: '' },
    );
    show(<ReminderListPage />);
    await screen.findByText('Call Karim');
    await user.type(screen.getByPlaceholderText('Invoice no / name / remarks'), 'Rahim');
    await user.click(screen.getByRole('button', { name: /^search$/i }));
    expect(screen.queryByText('Call Karim')).not.toBeInTheDocument();
    expect(screen.getByText('Call Rahim')).toBeInTheDocument();
  });
});
