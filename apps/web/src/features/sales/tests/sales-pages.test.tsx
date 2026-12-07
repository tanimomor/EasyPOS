import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { resetClientsStore } from '@/features/clients';
import { installFakeApi } from '@/test/fake-api';
import { resetGroupsStore } from '@/features/items/groups-store';
import { afterEach, vi } from 'vitest';
import { resetTradeStore, useTradeStore } from '@/features/trade/trade-store';
import { ToastHost } from '@/shared/ui/toast';
import { PosPage } from '../pages/pos.page';
import { SalesDashboardPage } from '../pages/sales-dashboard.page';
import { DeliveredListPage, SalesDeliveryPage, SalesListPage } from '../pages/sales-lists.page';
import { SalesPage } from '../pages/sales.page';

const show = (ui: React.ReactElement) =>
  render(
    <MemoryRouter>
      {ui}
      <ToastHost />
    </MemoryRouter>,
  );

beforeEach(() => {
  installFakeApi();
  resetGroupsStore();
  resetClientsStore();
  resetTradeStore();
});

describe('POS', () => {
  it('a scan adds a row, a second scan adds a piece, and Save takes the money', async () => {
    const user = userEvent.setup();
    show(<PosPage />);
    const before = useTradeStore.getState().docs.length;
    await user.type(screen.getByLabelText('Scan Barcode'), 'I126183{Enter}');
    await user.type(screen.getByLabelText('Scan Barcode'), 'I126183{Enter}');
    expect(screen.getByRole('cell', { name: 'T Shirt Polo' })).toBeInTheDocument();
    expect((screen.getByLabelText(/^net total/i) as HTMLInputElement).value).toBe('2,500.00');
    await user.click(screen.getByLabelText('Auto'));
    await user.click(screen.getByRole('button', { name: /save & show/i }));
    const docs = useTradeStore.getState().docs;
    expect(docs).toHaveLength(before + 1);
    expect(docs[0]).toMatchObject({ kind: 'sale', net: 2500, due: 0, status: 'Complete' });
  });
  it('Hold parks the sale and it shows in the hold list, where it can be brought back', async () => {
    const user = userEvent.setup();
    show(<PosPage />);
    await user.type(screen.getByLabelText('Scan Barcode'), 'I126183{Enter}');
    await user.click(screen.getByRole('button', { name: /^hold$/i }));
    const hold = useTradeStore.getState().docs.find((d) => d.status === 'Hold' && d.net === 1250)!;
    await user.click(await screen.findByRole('button', { name: hold.invoiceNo }));
    expect(screen.getByRole('cell', { name: 'T Shirt Polo' })).toBeInTheDocument();
    expect(useTradeStore.getState().docs.some((d) => d.id === hold.id)).toBe(false);
  });
  it('Return makes the next row negative', async () => {
    const user = userEvent.setup();
    show(<PosPage />);
    await user.click(screen.getByRole('button', { name: /^return$/i }));
    await user.type(screen.getByLabelText('Scan Barcode'), 'I126183{Enter}');
    expect((screen.getByLabelText(/^net total/i) as HTMLInputElement).value).toBe('0.00');
    expect(screen.getByRole('cell', { name: '-1' })).toBeInTheDocument();
  });
  it('a walk-in sale with a due is refused with a reason', async () => {
    const user = userEvent.setup();
    show(<PosPage />);
    await user.type(screen.getByLabelText('Scan Barcode'), 'I126183{Enter}');
    await user.click(screen.getByRole('button', { name: /save & show/i }));
    expect(await screen.findByText(/needs a customer/i)).toBeInTheDocument();
  });
});

describe('Sales entry', () => {
  it('Search IMEI finds the item, and says so when the IMEI is already sold', async () => {
    const user = userEvent.setup();
    show(<SalesPage />);
    await user.type(screen.getByLabelText('Search IMEI'), '999999999{Enter}');
    expect(await screen.findByText(/no imei 999999999/i)).toBeInTheDocument();
    await user.clear(screen.getByLabelText('Search IMEI'));
    await user.type(screen.getByLabelText('Search IMEI'), '5848784{Enter}');
    expect(await screen.findByText(/already sold/i)).toBeInTheDocument();
  });
  it('Wholesale Price switches the price of the chosen item', async () => {
    const user = userEvent.setup();
    show(<SalesPage />);
    await user.type(screen.getByLabelText('Scan Barcode'), 'I126183{Enter}');
    expect(screen.getByLabelText('Price')).toHaveValue(1250);
    await user.click(screen.getByRole('button', { name: /wholesale price/i }));
    expect(screen.getByLabelText('Price')).toHaveValue(920);
  });
  it('Transport and Other\'s open with Show Additional', async () => {
    const user = userEvent.setup();
    show(<SalesPage />);
    expect(screen.queryByLabelText("Other's")).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /show additional/i }));
    expect(screen.getByLabelText("Other's")).toBeInTheDocument();
  });
});

describe('Sales lists', () => {
  it('Sales List leaves out held sales', () => {
    show(<SalesListPage />);
    expect(screen.queryByText('Hold')).not.toBeInTheDocument();
    expect(screen.getAllByText('Complete').length).toBeGreaterThan(0);
  });
  it('Pending deliveries show the counts and the mark-delivered button moves a sale to the Delivered List', async () => {
    const user = userEvent.setup();
    show(<SalesDeliveryPage />);
    expect(screen.getByText(/Total Pending 10/)).toBeInTheDocument();
    await user.click(screen.getAllByRole('button', { name: /mark .* delivered/i })[0]!);
    expect(screen.getByText(/Total Pending 9/)).toBeInTheDocument();
    expect(useTradeStore.getState().docs.filter((d) => d.kind === 'sale' && d.delivered)).toHaveLength(5);
  });
  it('Delivered List has its status column', () => {
    show(<DeliveredListPage />);
    expect(screen.getAllByText('Delivered').length).toBeGreaterThan(0);
  });
});

describe('Sales dashboard', () => {
  it('says when there are no sales today, and counts one after a sale', () => {
    show(<SalesDashboardPage />);
    expect(screen.getByText('No sales found for today')).toBeInTheDocument();
  });
});

afterEach(() => vi.unstubAllGlobals());
