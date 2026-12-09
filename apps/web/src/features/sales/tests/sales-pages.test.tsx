import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { installFakeApi, type FakeApi } from '@/test/fake-api';
import { resetGroupsStore } from '@/features/items/groups-store';
import { afterEach, vi } from 'vitest';
import { ToastHost } from '@/shared/ui/toast';
import { PosPage } from '../pages/pos.page';
import { SalesDashboardPage } from '../pages/sales-dashboard.page';
import { DeliveredListPage, SalesDeliveryPage, SalesListPage } from '../pages/sales-lists.page';
import { SalesPage } from '../pages/sales.page';
import { SalesOrderPage } from '../pages/sales-order.page';
import { allDates, show as showAt } from '@/test/render';
import { isoDate } from '@/shared/lib/format';

const show = (ui: React.ReactElement) =>
  render(
    <MemoryRouter>
      {ui}
      <ToastHost />
    </MemoryRouter>,
  );

let api: FakeApi;
beforeEach(() => {
  api = installFakeApi();
  resetGroupsStore();
});

describe('POS', () => {
  const netTotal = () => (screen.getByLabelText(/^net total/i) as HTMLInputElement).value;
  const scan = async (user: ReturnType<typeof userEvent.setup>, total: string) => {
    await user.type(screen.getByLabelText('Scan Barcode'), 'I126183{Enter}');
    await waitFor(() => expect(netTotal()).toBe(total));
  };

  it('a scan adds a row, a second scan adds a piece, and Save takes the money', async () => {
    const user = userEvent.setup();
    show(<PosPage />);
    await scan(user, '1,250.00');
    await scan(user, '2,500.00');
    expect(screen.getByRole('cell', { name: 'T Shirt Polo' })).toBeInTheDocument();
    await user.click(screen.getByLabelText('Auto'));
    await user.click(screen.getByRole('button', { name: /save & show/i }));
    await waitFor(() => expect(api.trade.docs[0]).toMatchObject({ kind: 'sale', net: 250000, due: 0, status: 'Complete' }));
  });

  it('choosing an item from the search shows its details, and Add Item takes the qty typed there', async () => {
    const user = userEvent.setup();
    show(<PosPage />);
    await user.type(screen.getByLabelText('Search Item'), 'polo');
    await user.click(await screen.findByRole('button', { name: /t shirt polo/i }));
    expect(screen.getByLabelText(/^item code/i)).toHaveValue('I126183');
    expect(screen.getByLabelText('Item Name')).toHaveValue('T Shirt Polo');
    expect(screen.getByLabelText('Stock')).toHaveValue('12');
    expect(screen.getByLabelText('Search Item')).toHaveValue('T Shirt Polo');
    await user.clear(screen.getByLabelText('Qty'));
    await user.type(screen.getByLabelText('Qty'), '3');
    await user.click(screen.getByRole('button', { name: /add item/i }));
    expect(netTotal()).toBe('3,750.00');
    expect(screen.queryByLabelText(/^item code/i)).not.toBeInTheDocument();
    expect(screen.getByLabelText('Search Item')).toHaveValue('');
  });

  it('a row chosen in the list comes back to be changed, and Update changes that row only', async () => {
    const user = userEvent.setup();
    show(<PosPage />);
    await scan(user, '1,250.00');
    await user.click(screen.getByRole('cell', { name: 'T Shirt Polo' }));
    await waitFor(() => expect(screen.getByLabelText('Qty')).toHaveValue(1));
    await user.clear(screen.getByLabelText('Qty'));
    await user.type(screen.getByLabelText('Qty'), '4');
    await user.click(screen.getByRole('button', { name: /update item/i }));
    expect(netTotal()).toBe('5,000.00');
    expect(screen.getAllByRole('cell', { name: 'T Shirt Polo' })).toHaveLength(1);
    expect(screen.getByRole('button', { name: /add item/i })).toBeInTheDocument();
  });

  it('Hold parks the sale and it shows in the hold list, where it can be brought back', async () => {
    const user = userEvent.setup();
    show(<PosPage />);
    await scan(user, '1,250.00');
    await user.click(screen.getByRole('button', { name: /^hold$/i }));
    await waitFor(() => expect(api.trade.docs[0]?.status).toBe('Hold'));
    const hold = api.trade.docs[0]!;
    await user.click(await screen.findByRole('button', { name: hold.invoiceNo }));
    expect(await screen.findByRole('cell', { name: 'T Shirt Polo' })).toBeInTheDocument();
    expect(api.trade.docs.some((d) => d.id === hold.id)).toBe(false);
  });

  it('Return makes the next row negative', async () => {
    const user = userEvent.setup();
    show(<PosPage />);
    await user.click(screen.getByRole('button', { name: /^return$/i }));
    await user.type(screen.getByLabelText('Scan Barcode'), 'I126183{Enter}');
    expect(await screen.findByRole('cell', { name: '-1' })).toBeInTheDocument();
    expect(netTotal()).toBe('0.00');
  });

  it('a walk-in sale with a due is refused with a reason', async () => {
    const user = userEvent.setup();
    show(<PosPage />);
    await scan(user, '1,250.00');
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
  it('Sales List opens on today, and shows the older sales when the dates are emptied', async () => {
    const user = userEvent.setup();
    show(<SalesListPage />);
    expect(screen.getByLabelText('From Date')).toHaveValue(isoDate());
    expect(screen.getByLabelText('To Date')).toHaveValue(isoDate());
    await allDates(user);
    expect((await screen.findAllByText('Complete')).length).toBe(3);
  });

  it('marking a sale delivered takes it off the pending list', async () => {
    const user = userEvent.setup();
    show(<SalesDeliveryPage />);
    expect(await screen.findByText(/Total Pending 2/)).toBeInTheDocument();
    await user.click(screen.getAllByRole('button', { name: /mark .* delivered/i })[0]!);
    expect(await screen.findByText(/Total Pending 1/)).toBeInTheDocument();
    expect(api.trade.docs.filter((d) => d.delivered)).toHaveLength(2);
  });

  it('Delivered List has its status column', async () => {
    show(<DeliveredListPage />);
    expect(await screen.findByText('Delivered', { selector: 'span' })).toBeInTheDocument();
  });
});

describe('Sales order edit', () => {
  it('brings a saved order back into the form, and Submit Order writes over it', async () => {
    const user = userEvent.setup();
    const order = api.trade.docs.find((d) => d.kind === 'sales-order')!;
    const { id, invoiceNo } = order;
    const count = api.trade.docs.length;
    showAt(<SalesOrderPage />, `/sales/order?edit=${id}`);
    expect(await screen.findByRole('cell', { name: 'T Shirt Polo' })).toBeInTheDocument();
    expect(screen.getByLabelText('Qty of Item')).toHaveValue('2');
    await user.type(screen.getByLabelText('Remarks'), 'Friday');
    await user.click(screen.getByRole('button', { name: /submit order/i }));
    await waitFor(() => expect(api.trade.docs.find((d) => d.id === id)).toMatchObject({ invoiceNo, remarks: 'Friday', clientName: 'Kasem' }));
    expect(api.trade.docs).toHaveLength(count);
  });
});

describe('Customer is required', () => {
  it('Sales Entry does not save without a customer', async () => {
    const user = userEvent.setup();
    const count = api.trade.docs.length;
    show(<SalesPage />);
    await user.click(screen.getByRole('button', { name: /^submit$/i }));
    expect(await screen.findByText('Choose a customer first.')).toBeInTheDocument();
    expect(api.trade.docs).toHaveLength(count);
  });
});

describe('Sales dashboard', () => {
  it('says when there are no sales today', async () => {
    show(<SalesDashboardPage />);
    expect(await screen.findByText('No sales found for today')).toBeInTheDocument();
  });
});

afterEach(() => vi.unstubAllGlobals());
