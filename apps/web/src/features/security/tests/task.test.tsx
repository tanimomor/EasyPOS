import { act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { installFakeApi, type FakeApi } from '@/test/fake-api';
import { show } from '@/test/render';
import { tasks } from '../tasks-data';
import { TaskListPage, TaskPage } from '../pages/task.pages';

let api: FakeApi;
beforeEach(() => {
  localStorage.clear();
  api = installFakeApi();
  act(() => tasks.reset());
});
afterEach(() => vi.unstubAllGlobals());

describe('task entry and list', () => {
  it('saves a task with its defaults, and it shows in the list', async () => {
    const user = userEvent.setup();
    const first = show(<TaskPage />);
    await user.type(screen.getByLabelText(/task name/i), 'Call the supplier');
    await user.click(screen.getByRole('button', { name: /^submit$/i }));
    expect(tasks.all()[0]).toMatchObject({ title: 'Call the supplier', priority: 'Normal', status: 'Pending', completed: false });
    first.unmount();

    show(<TaskListPage />);
    expect(await screen.findByText('Call the supplier')).toBeInTheDocument();
    expect(screen.getByText('Normal')).toBeInTheDocument();
    expect(screen.getByText('Pending')).toBeInTheDocument();
  });

  it('requires a task name', async () => {
    const user = userEvent.setup();
    show(<TaskPage />);
    await user.click(screen.getByRole('button', { name: /^submit$/i }));
    expect(await screen.findByText(/task name is required/i)).toBeInTheDocument();
  });

  it('marks reminded once the remind date has come', async () => {
    api.tasks.push({ id: 't1', taskNo: 'TASK-00001', date: '2026-12-01', remindDate: '2020-01-01', title: 'Old reminder', description: '', priority: 'Normal', status: 'Pending', completed: false, assignedToId: null, assignedToName: '', reminded: true, entry: 'Demo', createdAt: '' });
    show(<TaskListPage />);
    await screen.findByText('Old reminder');
    const row = screen.getByText('Old reminder').closest('tr')!;
    expect(row.textContent).toMatch(/Yes/);
  });

  it('filters the list by search', async () => {
    const user = userEvent.setup();
    api.tasks.push(
      { id: 't1', taskNo: 'TASK-00001', date: '2026-12-01', remindDate: '', title: 'Call the supplier', description: '', priority: 'Normal', status: 'Pending', completed: false, assignedToId: null, assignedToName: '', reminded: false, entry: 'Demo', createdAt: '' },
      { id: 't2', taskNo: 'TASK-00002', date: '2026-12-02', remindDate: '', title: 'Clean the shelves', description: '', priority: 'Low', status: 'Pending', completed: false, assignedToId: null, assignedToName: '', reminded: false, entry: 'Demo', createdAt: '' },
    );
    show(<TaskListPage />);
    await screen.findByText('Call the supplier');
    await user.type(screen.getByPlaceholderText('Task number / name / assignee'), 'shelves');
    await user.click(screen.getByRole('button', { name: /^search$/i }));
    expect(screen.queryByText('Call the supplier')).not.toBeInTheDocument();
    expect(screen.getByText('Clean the shelves')).toBeInTheDocument();
  });
});
