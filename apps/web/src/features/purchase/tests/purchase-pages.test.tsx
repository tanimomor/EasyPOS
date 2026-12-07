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
import { PurchaseListPage, PurchaseOrderListPage, PurchaseReturnedListPage } from '../pages/purchase-lists.page';
import { PurchasePage } from '../pages/purchase.page';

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

describe('Purchase entry', () => {
  it('adds a row by scanning, works out the totals, and saves', async () => {
    const user = userEvent.setup();
    show(<PurchasePage />);
    const before = useTradeStore.getState().docs.length;
    await user.type(screen.getByLabelText('Search Supplier'), 'walton');
    await user.click(await screen.findByRole('button', { name: /walton distribution/i }));
    await user.type(screen.getByLabelText('Scan Barcode'), 'I126183{Enter}');
    expect(screen.getByLabelText('Qty')).toHaveValue(1);
    await user.click(screen.getByRole('button', { name: /^add$/i }));
    expect(screen.getByRole('cell', { name: 'T Shirt Polo' })).toBeInTheDocument();
    expect((screen.getByLabelText('Total') as HTMLInputElement).value).toBe('590.00');
    await user.click(screen.getByLabelText('Auto'));
    expect((screen.getByLabelText('Due') as HTMLInputElement).value).toBe('0.00');
    await user.click(screen.getByRole('button', { name: /^submit$/i }));
    expect(useTradeStore.getState().docs).toHaveLength(before + 1);
    expect(useTradeStore.getState().docs[0]).toMatchObject({ kind: 'purchase', net: 590, due: 0 });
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
  it('lists the orders with their status', () => {
    show(<PurchaseOrderListPage />);
    expect(screen.getAllByText('Pending').length).toBeGreaterThan(0);
  });
  it('lists purchases and filters them by the search box', async () => {
    const user = userEvent.setup();
    show(<PurchaseListPage />);
    expect(screen.getAllByText('Walton Distribution').length).toBeGreaterThan(0);
    await user.type(screen.getByLabelText(/search \(multiple\)/i), 'hikvision');
    await user.click(screen.getByRole('button', { name: /^search$/i }));
    expect(screen.queryByText('Walton Distribution')).not.toBeInTheDocument();
    expect(screen.getByText('Hikvision BD')).toBeInTheDocument();
  });
  it('shows the returned list', () => {
    show(<PurchaseReturnedListPage />);
    expect(screen.getByText('Supplier Name')).toBeInTheDocument();
  });
});

afterEach(() => vi.unstubAllGlobals());
