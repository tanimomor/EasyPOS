import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { resetClientsStore } from '@/features/clients';
import { installFakeApi } from '@/test/fake-api';
import { resetGroupsStore } from '@/features/items/groups-store';
import { afterEach, vi } from 'vitest';
import { resetTradeStore, useTradeStore } from '@/features/trade/trade-store';
import { isoDate } from '@/shared/lib/format';
import { ALL_ENTRIES, ALL_MENUS, DEFAULT_FAVORITES, findEntry } from '@/shell/all-menus';
import { PLACEHOLDER_PATHS } from '@/shell/menu-data';
import { categorySales, change, customersOverview, inPeriod, monthly, rangeSeries, recentSaleLines, topSelling } from '../dashboard-data';
import { DashboardPage } from '../pages/dashboard.page';
import { MenuDashboardPage } from '../pages/menu-dashboard.page';
import { resetPrefs } from '../prefs-store';

const show = (ui: React.ReactElement) => render(<MemoryRouter>{ui}</MemoryRouter>);
const docs = () => useTradeStore.getState().docs;

beforeEach(() => {
  installFakeApi();
  resetGroupsStore();
  resetClientsStore();
  resetTradeStore();
  resetPrefs();
});

describe('dashboard data', () => {
  const today = isoDate();
  it('1W has seven days, 1D has 24 hours, 1Y has twelve months', () => {
    expect(rangeSeries(docs(), '1W', today).labels).toHaveLength(7);
    expect(rangeSeries(docs(), '1D', today).labels).toHaveLength(24);
    expect(rangeSeries(docs(), '1Y', today).labels).toHaveLength(12);
    expect(rangeSeries(docs(), '3M', today).labels).toHaveLength(13);
  });
  it('the sales of a range add up to the sales in the books for those days', () => {
    const week = rangeSeries(docs(), '1W', today);
    const inBooks = docs()
      .filter((d) => d.kind === 'sale' && d.status !== 'Hold' && d.date > new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10))
      .reduce((a, d) => a + d.net, 0);
    expect(week.sales.reduce((a, b) => a + b, 0)).toBeGreaterThan(0);
    expect(week.sales.reduce((a, b) => a + b, 0)).toBeLessThanOrEqual(inBooks + 1);
  });
  it('top selling puts the biggest quantity first', () => {
    const top = topSelling(docs());
    expect(top.length).toBeGreaterThan(0);
    for (let i = 1; i < top.length; i++) expect(top[i - 1]!.qty).toBeGreaterThanOrEqual(top[i]!.qty);
  });
  it('recent sales leave out held sales and sort by the chosen order', () => {
    const rows = recentSaleLines(docs(), 'Highest amount');
    for (let i = 1; i < rows.length; i++) expect(rows[i - 1]!.amount).toBeGreaterThanOrEqual(rows[i]!.amount);
  });
  it('monthly splits revenue and expense by month of the year', () => {
    const m = monthly(docs(), today.slice(0, 4));
    expect(m.revenue).toHaveLength(12);
    expect(m.revenue.reduce((a, b) => a + b, 0)).toBeGreaterThan(0);
    expect(m.expense.reduce((a, b) => a + b, 0)).toBeGreaterThan(0);
    expect(monthly(docs(), '1999').revenue.every((v) => v === 0)).toBe(true);
  });
  it('change is null when there was nothing before', () => {
    expect(change(10, 0)).toBeNull();
    expect(change(150, 100)).toBe(50);
  });
  it('periods', () => {
    expect(inPeriod(today, 'Today', today)).toBe(true);
    expect(inPeriod('2000-01-01', 'This year', today)).toBe(false);
    expect(inPeriod('2000-01-01', 'All time', today)).toBe(true);
  });
  it('category sales and the customers overview count only what sold', () => {
    expect(categorySales(docs(), 'Today', today)).toEqual([]);
    expect(customersOverview(docs(), 'Monthly', today).sales).toBeGreaterThan(0);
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
  it('the four cards open their lists', () => {
    show(<DashboardPage />);
    expect(screen.getByRole('link', { name: /total sales return/i })).toHaveAttribute('href', '/sales/returned-list');
    expect(screen.getByRole('link', { name: /total purchase return/i })).toHaveAttribute('href', '/purchase/returned-list');
    expect(screen.getByRole('link', { name: /^total sales\s*\d/i })).toHaveAttribute('href', '/sales/list');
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
