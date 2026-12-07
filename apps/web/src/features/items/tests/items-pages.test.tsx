import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { ToastHost } from '@/shared/ui/toast';
import { resetItemsStore, useItemsStore } from '../items-store';
import { AddItemPage } from '../pages/add-item.page';
import { BarcodeChangePage } from '../pages/barcode-change.page';
import { BarcodeGeneratorPage } from '../pages/barcode-generator.page';
import { ImeiCheckPage } from '../pages/imei-check.page';
import { NamedSetupPage } from '../pages/named-setup.page';
import { OfferDiscountPage } from '../pages/offer-discount.page';
import { TransferItemPage } from '../pages/transfer-item.page';
import { ViewItemsPage } from '../pages/view-items.page';

const show = (ui: React.ReactElement) =>
  render(
    <MemoryRouter>
      {ui}
      <ToastHost />
    </MemoryRouter>,
  );

beforeEach(() => resetItemsStore());

describe('View Items', () => {
  it('lists items and filters with the search box', async () => {
    const user = userEvent.setup();
    show(<ViewItemsPage />);
    expect(screen.getByRole('heading', { name: /product list/i })).toBeInTheDocument();
    expect(screen.getByText('T Shirt Polo')).toBeInTheDocument();
    await user.type(screen.getByLabelText(/search by name, code, category or company/i), 'cake');
    await user.click(screen.getByRole('button', { name: /^search$/i }));
    expect(screen.getByText('chocolate cake')).toBeInTheDocument();
    expect(screen.queryByText('T Shirt Polo')).not.toBeInTheDocument();
  });
});

describe('Category setup', () => {
  it('adds a category and shows it in the recent list', async () => {
    const user = userEvent.setup();
    show(<NamedSetupPage kind="category" />);
    await user.type(screen.getByLabelText(/category name/i), 'Gadgets');
    await user.click(screen.getByRole('button', { name: /^add$/i }));
    expect(useItemsStore.getState().categories[0]?.name).toBe('Gadgets');
    expect(await screen.findByText('Gadgets')).toBeInTheDocument();
  });
});

describe('Barcode Generator', () => {
  it('fills the item details when an item is scanned and adds a row to the list', async () => {
    const user = userEvent.setup();
    show(<BarcodeGeneratorPage />);
    await user.type(screen.getByLabelText('Scan Barcode'), 'I126183{Enter}');
    expect(screen.getByLabelText('Item Name')).toHaveValue('T Shirt Polo');
    const list = screen.getByLabelText('Labels to print');
    expect(within(list).getByText('T Shirt Polo')).toBeInTheDocument();
  });
  it('says so when the code is unknown', async () => {
    const user = userEvent.setup();
    show(<BarcodeGeneratorPage />);
    await user.type(screen.getByLabelText('Scan Barcode'), 'nope{Enter}');
    expect(await screen.findByText(/no item has the code nope/i)).toBeInTheDocument();
  });
  it('shows the sheet maths from the margins', () => {
    show(<BarcodeGeneratorPage />);
    expect(screen.getByText(/44 labels/)).toBeInTheDocument();
  });
});

describe('Transfer Item', () => {
  it('shows the invoice number and refuses an empty submit', async () => {
    const user = userEvent.setup();
    show(<TransferItemPage />);
    expect((screen.getByLabelText(/invoice number/i) as HTMLInputElement).value).toMatch(/^T-/);
    await user.click(screen.getByRole('button', { name: /submit transfer/i }));
    expect(await screen.findByText(/choose the item to transfer from/i)).toBeInTheDocument();
  });
});

describe('IMEI Check', () => {
  it('lists the serial numbers and filters them', async () => {
    const user = userEvent.setup();
    show(<ImeiCheckPage />);
    const first = useItemsStore.getState().imeis[0]!;
    expect(screen.getAllByText(first.serial).length).toBeGreaterThan(0);
    await user.type(screen.getByLabelText('Search Here'), 'zzzz');
    expect(screen.getByText('No IMEI found')).toBeInTheDocument();
  });
});

describe('Barcode Change', () => {
  it('changes the code of the scanned item', async () => {
    const user = userEvent.setup();
    show(<BarcodeChangePage />);
    await user.type(screen.getByLabelText('Scan Barcode'), 'I126183{Enter}');
    expect(screen.getByLabelText('Current Item Code')).toHaveValue('I126183');
    await user.type(screen.getByLabelText('New Item Code'), 'BRAND-NEW');
    await user.click(screen.getByRole('button', { name: /change barcode/i }));
    expect(useItemsStore.getState().items.find((i) => i.name === 'T Shirt Polo')?.code).toBe('BRAND-NEW');
    expect(screen.getByLabelText('Current Item Code')).toHaveValue('BRAND-NEW');
  });
});

describe('Offer & Discount', () => {
  it('works out the discount amount from the percent and saves the offer', async () => {
    const user = userEvent.setup();
    show(<OfferDiscountPage />);
    await user.type(screen.getByLabelText('Scan Barcode'), 'I126183{Enter}');
    await user.type(screen.getByLabelText(/discount \(%\)/i), '10');
    expect(screen.getByLabelText('Discount Amount')).toHaveValue('125.00');
    await user.click(screen.getByRole('button', { name: /submit discount/i }));
    expect(useItemsStore.getState().discounts).toHaveLength(1);
  });
  it('says Value Wise is not built', async () => {
    const user = userEvent.setup();
    show(<OfferDiscountPage />);
    await user.click(screen.getByRole('button', { name: /value wise/i }));
    expect(screen.getByText(/not in the design pictures/i)).toBeInTheDocument();
  });
});

describe('Edit item', () => {
  it('the Edit button opens the Add Item form filled with that item, and saving updates it', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/inventory/item/view-items']}>
        <Routes>
          <Route path="/inventory/item/view-items" element={<ViewItemsPage />} />
          <Route path="/inventory/item/add-item" element={<AddItemPage />} />
        </Routes>
        <ToastHost />
      </MemoryRouter>,
    );
    await user.click(screen.getByRole('button', { name: 'Edit T Shirt Polo' }));
    expect(screen.getByRole('heading', { name: 'Edit Item' })).toBeInTheDocument();
    expect(screen.getByLabelText(/item code\/barcode/i)).toHaveValue('I126183');
    expect(screen.getByLabelText(/item code\/barcode/i)).toHaveAttribute('readonly');
    const name = screen.getByLabelText(/^item name/i);
    await user.clear(name);
    await user.type(name, 'T Shirt Polo Blue');
    await user.click(screen.getByRole('button', { name: /update item/i }));
    expect(useItemsStore.getState().items.find((i) => i.code === 'I126183')?.name).toBe('T Shirt Polo Blue');
    expect(await screen.findByRole('heading', { name: /product list/i })).toBeInTheDocument();
  });
});
