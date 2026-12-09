import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetGroupsStore } from '@/features/items/groups-store';
import { installFakeApi, type FakeApi } from '@/test/fake-api';
import { allDates, show } from '@/test/render';
import { PurchaseListPage, PurchaseOrderListPage, PurchaseReturnedListPage } from '../pages/purchase-lists.page';
import { PurchasePage } from '../pages/purchase.page';

let api: FakeApi;
beforeEach(() => {
  api = installFakeApi();
  resetGroupsStore();
});
afterEach(() => vi.unstubAllGlobals());

describe('Purchase entry', () => {
  it('adds a row by scanning, works out the totals, and saves it on the server', async () => {
    const user = userEvent.setup();
    show(<PurchasePage />);
    await user.type(screen.getByLabelText('Search Supplier'), 'walton');
    await user.click(await screen.findByRole('button', { name: /walton distribution/i }));
    await user.type(screen.getByLabelText('Scan Barcode'), 'I126183{Enter}');
    await waitFor(() => expect(screen.getByLabelText('Qty')).toHaveValue(1));
    await user.click(screen.getByRole('button', { name: /^add$/i }));
    expect(screen.getByRole('cell', { name: 'T Shirt Polo' })).toBeInTheDocument();
    expect((screen.getByLabelText('Total') as HTMLInputElement).value).toBe('590.00');
    await user.click(screen.getByLabelText('Auto'));
    expect((screen.getByLabelText('Due') as HTMLInputElement).value).toBe('0.00');
    await user.click(screen.getByRole('button', { name: /^submit$/i }));
    expect(await screen.findByText(/purchase .* saved/i)).toBeInTheDocument();
    expect(api.trade.docs[0]).toMatchObject({ kind: 'purchase', net: 59000, due: 0, clientName: 'Walton Distribution' });
    expect(screen.queryByRole('cell', { name: 'T Shirt Polo' })).not.toBeInTheDocument();
  });

  it('offers the latest items on a click, and shows the one that is chosen', async () => {
    const user = userEvent.setup();
    show(<PurchasePage />);
    await user.click(screen.getByLabelText('Search Item'));
    const list = await screen.findByRole('listbox', { name: 'Recently added items' });
    expect(within(list).getAllByRole('option')).toHaveLength(5);
    const first = within(list).getAllByRole('button')[0]!;
    const name = first.querySelector('b')!.textContent!;
    await user.click(first);
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(screen.getByLabelText('Search Item')).toHaveValue(name);
    expect(screen.getByLabelText('Item Name')).toHaveValue(name);
    await user.click(screen.getByLabelText('Search Item'));
    expect(await screen.findByRole('listbox', { name: 'Recently added items' })).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('edits a row of the list in the form, and lets it go when it is clicked again', async () => {
    const user = userEvent.setup();
    show(<PurchasePage />);
    await user.type(screen.getByLabelText('Scan Barcode'), 'I126183{Enter}');
    await waitFor(() => expect(screen.getByLabelText('Qty')).toHaveValue(1));
    await user.click(screen.getByRole('button', { name: /^add$/i }));
    const row = () => screen.getByRole('cell', { name: 'T Shirt Polo' });

    await user.click(row());
    await waitFor(() => expect(screen.getByLabelText('Item Name')).toHaveValue('T Shirt Polo'));
    await user.click(row());
    expect(screen.queryByLabelText('Item Name')).not.toBeInTheDocument();

    await user.click(row());
    await waitFor(() => expect(screen.getByLabelText('Qty')).toHaveValue(1));
    await user.clear(screen.getByLabelText('Qty'));
    await user.type(screen.getByLabelText('Qty'), '5');
    await user.click(screen.getByRole('button', { name: /^update$/i }));
    expect((screen.getByLabelText('Total') as HTMLInputElement).value).toBe('2,950.00');
    expect(screen.getAllByRole('cell', { name: 'T Shirt Polo' })).toHaveLength(1);
  });

  it('keeps the rows when the server refuses', async () => {
    const user = userEvent.setup();
    show(<PurchasePage />);
    await user.type(screen.getByLabelText('Search Supplier'), 'walton');
    await user.click(await screen.findByRole('button', { name: /walton distribution/i }));
    await user.type(screen.getByLabelText('Scan Barcode'), 'I126183{Enter}');
    await waitFor(() => expect(screen.getByLabelText('Qty')).toHaveValue(1));
    await user.click(screen.getByRole('button', { name: /^add$/i }));
    api.failNext('/purchases', 500, 'internal', 'The server is not answering');
    await user.click(screen.getByRole('button', { name: /^submit$/i }));
    expect(await screen.findByText('The server is not answering')).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: 'T Shirt Polo' })).toBeInTheDocument();
  });

  it('says what is missing', async () => {
    const user = userEvent.setup();
    show(<PurchasePage />);
    await user.click(screen.getByRole('button', { name: /^submit$/i }));
    expect(await screen.findByText(/add at least one item/i)).toBeInTheDocument();
  });

  it('Cut needs a chosen row', async () => {
    const user = userEvent.setup();
    show(<PurchasePage />);
    await user.click(screen.getByRole('button', { name: /^cut$/i }));
    expect(await screen.findByText(/click a row in the list first/i)).toBeInTheDocument();
  });
});

describe('Purchase lists', () => {
  it('lists the orders with their status', async () => {
    show(<PurchaseOrderListPage />);
    await allDates(userEvent.setup());
    expect(await screen.findByText('Pending')).toBeInTheDocument();
  });

  it('lists purchases and searches them on the server', async () => {
    const user = userEvent.setup();
    show(<PurchaseListPage />);
    await allDates(user);
    expect(await screen.findByText('Walton Distribution')).toBeInTheDocument();
    await user.type(screen.getByLabelText(/search \(multiple\)/i), 'hikvision');
    await user.click(screen.getByRole('button', { name: /^search$/i }));
    await waitFor(() => expect(screen.queryByText('Walton Distribution')).not.toBeInTheDocument());
    expect(screen.getByText('Hikvision BD')).toBeInTheDocument();
  });

  it('shows the returned list', () => {
    show(<PurchaseReturnedListPage />);
    expect(screen.getByText('Supplier Name')).toBeInTheDocument();
  });
});
