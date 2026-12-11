import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetGroupsStore } from '@/features/items/groups-store';
import { installFakeApi, type FakeApi } from '@/test/fake-api';
import { show } from '@/test/render';
import { resetReportPins } from '../pins-store';
import { REPORTS } from '../report-defs';
import { readAll } from '../reports-data';
import { ReportsRoutes } from '../reports-routes';

let api: FakeApi;
beforeEach(() => {
  api = installFakeApi();
  resetGroupsStore();
  resetReportPins();
});
afterEach(() => vi.unstubAllGlobals());

const open = (path: string) =>
  show(
    <Routes>
      {ReportsRoutes()}
      <Route path="*" element={null} />
    </Routes>,
    path,
  );

const total = (label: string) => within(screen.getByLabelText('Totals')).getByText(label).nextElementSibling?.textContent;

describe('Reports Dashboard', () => {
  it('shows every report, opens the ready ones and says which come later', async () => {
    const user = userEvent.setup();
    open('/reports');
    const all = screen.getByRole('list', { name: 'All Reports' });
    expect(within(all).getAllByRole('listitem')).toHaveLength(30);
    expect(within(all).getByRole('link', { name: /sales reports\s*view/i })).toHaveAttribute('href', '/reports/sales');
    await user.click(within(all).getByRole('button', { name: /^cashbook reports/i }));
    expect(await screen.findByText(/cashbook reports will come after/i)).toBeInTheDocument();
  });

  it('searches and pins', async () => {
    const user = userEvent.setup();
    open('/reports');
    const pinned = screen.getByLabelText('Pinned Favorites');
    expect(within(pinned).getAllByRole('listitem')).toHaveLength(2);
    await user.type(screen.getByLabelText('Search reports'), 'stock');
    await user.click(screen.getByRole('button', { name: 'Pin Stock Reports' }));
    expect(within(pinned).getAllByRole('listitem')).toHaveLength(3);
  });
});

describe('a report', () => {
  it('adds up the sales of the chosen dates', async () => {
    const user = userEvent.setup();
    open('/reports/sales');
    // The made-up sales are from January 2026, outside this month.
    expect(await screen.findByText('Nothing to show for this period')).toBeInTheDocument();
    await user.clear(screen.getByLabelText('From Date'));
    await user.type(screen.getByLabelText('From Date'), '2026-01-01');
    await user.click(screen.getByRole('button', { name: /^search$/i }));
    await waitFor(() => expect(total('Rows')).toBe('3'));
    expect(total('Net')).toBe('5,000.00');
    await user.type(screen.getByLabelText(/search \(multiple\)/i), 'kasem');
    await user.click(screen.getByRole('button', { name: /^search$/i }));
    await waitFor(() => expect(total('Net')).toBe('2,500.00'));
  });

  it('values the stock at the present prices', async () => {
    open('/reports/stock');
    expect(await screen.findByRole('cell', { name: 'T Shirt Polo' })).toBeInTheDocument();
    const sum = api.products.reduce((a, p) => a + (p.stock * p.purchasePrice) / 100, 0);
    expect(total('Value (Purchase)')).toBe(sum.toLocaleString('en-IN', { minimumFractionDigits: 2 }));
  });

  it('shows what the server refused', async () => {
    api.failNext('/purchases', 403, 'forbidden', 'You do not have access to this');
    open('/reports/purchase');
    expect(await screen.findByText(/do not have access/i)).toBeInTheDocument();
  });

  it('goes back to the dashboard for a report that is not built', () => {
    open('/reports/cashbook');
    expect(screen.getByRole('heading', { name: /reports dashboard/i })).toBeInTheDocument();
    expect(REPORTS.cashbook).toBeUndefined();
  });
});

describe('reading every page', () => {
  const pages = (count: number) => async (page: number, limit: number) => ({ items: Array(limit).fill(page) as number[], total: count * limit, page, limit, pages: count });

  it('stops at the limit and says the list was cut', async () => {
    expect(await readAll(pages(2))).toMatchObject({ cut: false });
    const long = await readAll(pages(50), 200);
    expect(long.rows).toHaveLength(200);
    expect(long.cut).toBe(true);
  });
});
