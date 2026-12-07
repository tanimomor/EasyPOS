import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { installFakeApi } from '@/test/fake-api';
import { resetGroupsStore } from '@/features/items/groups-store';
import { afterEach, vi } from 'vitest';
import { isoDate } from '@/shared/lib/format';
import { ALL_ENTRIES, ALL_MENUS, DEFAULT_FAVORITES, findEntry } from '@/shell/all-menus';
import { PLACEHOLDER_PATHS } from '@/shell/menu-data';
import { change, customersOverview, monthly, rangeSeries, type Books } from '../dashboard-data';
import { DashboardPage } from '../pages/dashboard.page';
import { MenuDashboardPage } from '../pages/menu-dashboard.page';
import { resetPrefs } from '../prefs-store';

const show = (ui: React.ReactElement) => render(<MemoryRouter>{ui}</MemoryRouter>);

beforeEach(() => {
  installFakeApi();
  resetGroupsStore();
  resetPrefs();
});

describe('dashboard data', () => {
  const today = '2026-12-07';
  const books: Books = {
    days: [
      { date: '2026-12-07', kind: 'sale', count: 2, net: 300 },
      { date: '2026-12-02', kind: 'sale', count: 1, net: 100 },
      { date: '2026-11-01', kind: 'sale', count: 1, net: 50 },
      { date: '2026-12-05', kind: 'purchase', count: 1, net: 80 },
      { date: '2026-12-06', kind: 'sales-return', count: 1, net: 20 },
    ],
    salesHours: [{ hour: 14, net: 300 }],
    purchaseHours: [],
  };
  const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

  it('1W has seven days, 1D has 24 hours, 1Y has twelve months', () => {
    expect(rangeSeries(books, '1W', today).labels).toHaveLength(7);
    expect(rangeSeries(books, '1D', today).labels).toHaveLength(24);
    expect(rangeSeries(books, '1Y', today).labels).toHaveLength(12);
    expect(rangeSeries(books, '3M', today).labels).toHaveLength(13);
  });
  it('adds only what falls in the range', () => {
    const week = rangeSeries(books, '1W', today);
    expect(sum(week.sales)).toBe(400);
    expect(sum(week.purchase)).toBe(80);
    expect(rangeSeries(books, '1D', today).sales[14]).toBe(300);
  });
  it('monthly splits revenue and expense by month of the year', () => {
    const m = monthly(books.days, '2026');
    expect(m.revenue[10]).toBe(50);
    expect(m.revenue[11]).toBe(400);
    expect(m.expense[11]).toBe(80);
    expect(monthly(books.days, '1999').revenue.every((v) => v === 0)).toBe(true);
  });
  it('change is null when there was nothing before', () => {
    expect(change(10, 0)).toBeNull();
    expect(change(150, 100)).toBe(50);
  });
  it('the customers overview counts sales and returns of the period', () => {
    expect(customersOverview(books.days, 'Weekly', today)).toMatchObject({ sales: 3, returns: 1 });
  });
});

describe('all menus', () => {
  it('has the entry counts of the design (Inventory also has Sub Category and Purchase From)', () => {
    const counts = Object.fromEntries(ALL_MENUS.map((c) => [c.name, c.entries.length]));
    expect(counts).toMatchObject({ Accounts: 13, Bank: 9, Client: 4, 'Client Payment': 2, 'Client Receive': 2, Dashboard: 2, Employee: 7, Honorarium: 4, Inventory: 13, Others: 8, Purchases: 6, Reports: 1, Sales: 9, Security: 12 });
  });
  it('every entry has an icon and a path, paths are unique, and every default favourite exists', () => {
    expect(new Set(ALL_ENTRIES.map((e) => e.path)).size).toBe(ALL_ENTRIES.length);
    for (const e of ALL_ENTRIES) expect(e.icon).toBeTruthy();
    for (const p of DEFAULT_FAVORITES) expect(findEntry(p)).toBeTruthy();
    expect(DEFAULT_FAVORITES).toHaveLength(21);
  });
  it('an entry with no screen opens a placeholder route', () => {
    for (const e of ALL_ENTRIES.filter((x) => x.status === 'none')) expect(PLACEHOLDER_PATHS).toContain(e.path);
  });
});

describe('Menu Dashboard', () => {
  it('shows the 21 pinned tiles, and unpinning removes one', async () => {
    const user = userEvent.setup();
    show(<MenuDashboardPage />);
    const fav = screen.getByLabelText('Pinned Favorites');
    expect(within(fav).getAllByRole('listitem')).toHaveLength(21);
    await user.click(within(fav).getByRole('button', { name: 'Unpin Add Item' }));
    expect(within(fav).getAllByRole('listitem')).toHaveLength(20);
  });
  it('pinning an entry adds a tile', async () => {
    const user = userEvent.setup();
    show(<MenuDashboardPage />);
    await user.click(within(screen.getByLabelText('Sales')).getByRole('button', { name: 'Pin Sales List' }));
    expect(within(screen.getByLabelText('Pinned Favorites')).getByText('Sales List')).toBeInTheDocument();
  });
  it('the search box narrows the menus', async () => {
    const user = userEvent.setup();
    show(<MenuDashboardPage />);
    await user.type(screen.getByLabelText('Search menu'), 'barcode');
    expect(screen.queryByLabelText('Accounts')).not.toBeInTheDocument();
    expect(within(screen.getByLabelText('Inventory')).getAllByRole('link')).toHaveLength(2);
  });
});

describe('Dashboard', () => {
  it('shows the first-steps card with 3/4 and hides it on request', async () => {
    const user = userEvent.setup();
    show(<DashboardPage />);
    await waitFor(() => expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '3'));
    await user.click(screen.getByRole('button', { name: 'আর দেখাবেন না' }));
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
  });
  it('the four cards open their lists', async () => {
    show(<DashboardPage />);
    expect(screen.getByRole('link', { name: /total sales return/i })).toHaveAttribute('href', '/sales/returned-list');
    expect(screen.getByRole('link', { name: /total purchase return/i })).toHaveAttribute('href', '/purchase/returned-list');
    await waitFor(() => expect(screen.getByRole('link', { name: /^total sales\s*5,000/i })).toHaveAttribute('href', '/sales/list'));
  });
  it('the range buttons change the chart summary', async () => {
    const user = userEvent.setup();
    show(<DashboardPage />);
    const first = screen.getAllByRole('img').find((i) => i.getAttribute('aria-label')?.includes('for 1W'));
    expect(first).toBeTruthy();
    await user.click(screen.getByRole('button', { name: '1M' }));
    expect(screen.getAllByRole('img').some((i) => i.getAttribute('aria-label')?.includes('for 1M'))).toBe(true);
  });
  it('low stock lists the empty and negative items first', async () => {
    show(<DashboardPage />);
    const card = screen.getByLabelText('Low Stock Products');
    expect(await within(card).findByText('Nagra-ADC')).toBeInTheDocument();
  });
  it('the Expenses tab says it is not in the design', async () => {
    const user = userEvent.setup();
    show(<DashboardPage />);
    await user.click(screen.getByRole('tab', { name: 'Expenses' }));
    expect(screen.getByText(/not in the design yet/i)).toBeInTheDocument();
  });
});

afterEach(() => vi.unstubAllGlobals());
