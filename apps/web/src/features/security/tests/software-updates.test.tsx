import { act, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { installFakeApi, type FakeApi } from '@/test/fake-api';
import { show } from '@/test/render';
import { resetSoftwareUpdatesStore } from '../security-data';
import { SoftwareUpdatesPage } from '../pages/software-updates.page';

let api: FakeApi;
beforeEach(() => {
  localStorage.clear();
  api = installFakeApi();
  act(() => resetSoftwareUpdatesStore());
});
afterEach(() => vi.unstubAllGlobals());

describe('Software Updates', () => {
  it('lists the feed newest first, with counts', async () => {
    show(<SoftwareUpdatesPage />);
    expect(await screen.findByText('Dashboard and reports')).toBeInTheDocument();
    expect(screen.getByText('2 new')).toBeInTheDocument();
    const titles = screen.getAllByText(/Items, Clients, Purchase and Sales|Dashboard and reports/);
    expect(titles[0]).toHaveTextContent('Dashboard and reports');
  });

  it('marks the newest entry read (entries start expanded)', async () => {
    const user = userEvent.setup();
    show(<SoftwareUpdatesPage />);
    const heading = await screen.findByText('Dashboard and reports');
    const card = heading.closest('.card')!;

    await user.click(within(card as HTMLElement).getByRole('button', { name: /mark as read/i }));

    expect(await screen.findByText('1 new')).toBeInTheDocument();
    expect(api.softwareUpdates.find((u) => u.number === 2)!.read).toBe(true);
  });

  it('collapses and expands an entry', async () => {
    const user = userEvent.setup();
    show(<SoftwareUpdatesPage />);
    await screen.findByText('Dashboard and reports');

    await user.click(screen.getByRole('button', { name: 'Collapse #2' }));
    expect(screen.queryByText('A Dashboard and ten reports.')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Expand #2' }));
    expect(screen.getByText('A Dashboard and ten reports.')).toBeInTheDocument();
  });

  it('dismisses all at once', async () => {
    const user = userEvent.setup();
    show(<SoftwareUpdatesPage />);
    await screen.findByText('Dashboard and reports');

    await user.click(screen.getByRole('button', { name: /dismiss all/i }));

    expect(await screen.findByText('0 new')).toBeInTheDocument();
    expect(api.softwareUpdates.every((u) => u.read)).toBe(true);
  });
});
