import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { installFakeApi, type FakeApi } from '@/test/fake-api';
import { show } from '@/test/render';
import { resetGroupsStore } from '../groups-store';
import { resetLabelDesignStore } from '../label-design-store';
import { AddItemPage } from '../pages/add-item.page';
import { BarcodeChangePage } from '../pages/barcode-change.page';
import { BarcodeGeneratorPage } from '../pages/barcode-generator.page';
import { ImeiCheckPage } from '../pages/imei-check.page';
import { NamedSetupPage } from '../pages/named-setup.page';
import { OfferDiscountPage } from '../pages/offer-discount.page';
import { TransferItemPage } from '../pages/transfer-item.page';
import { ViewItemsPage } from '../pages/view-items.page';

let api: FakeApi;
beforeEach(() => {
  api = installFakeApi();
  resetGroupsStore();
  resetLabelDesignStore();
});
afterEach(() => vi.unstubAllGlobals());

const idOf = (code: string) => api.products.find((p) => p.code === code)!.id;

describe('View Items', () => {
  it('shows the items as a grid, and remembers that choice', async () => {
    const user = userEvent.setup();
    const first = show(<ViewItemsPage />);
    await screen.findByText('T Shirt Polo');
    await user.click(screen.getByRole('button', { name: 'Grid' }));
    expect(screen.getByRole('article', { name: 'T Shirt Polo' })).toHaveTextContent('৳1,250');
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    first.unmount();
    show(<ViewItemsPage />);
    expect(await screen.findByRole('article', { name: 'T Shirt Polo' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'List' }));
    expect(screen.getByRole('table')).toBeInTheDocument();
  });

  it('shows a loading line, then the items the server sent', async () => {
    show(<ViewItemsPage />);
    expect(screen.getByRole('heading', { name: /product list/i })).toBeInTheDocument();
    expect(await screen.findByText('T Shirt Polo')).toBeInTheDocument();
    expect(screen.getByText('Shirt')).toBeInTheDocument();
    expect(screen.getByText('1,250')).toBeInTheDocument();
  });

  it('searches on the server and says when nothing matches', async () => {
    const user = userEvent.setup();
    show(<ViewItemsPage />);
    await screen.findByText('T Shirt Polo');
    await user.type(screen.getByLabelText(/search by name, code, category or company/i), 'cake');
    await waitFor(() => expect(screen.queryByText('T Shirt Polo')).not.toBeInTheDocument());
    expect(screen.getByText('chocolate cake')).toBeInTheDocument();
    await user.clear(screen.getByLabelText(/search by name, code, category or company/i));
    await user.type(screen.getByLabelText(/search by name, code, category or company/i), 'zzzz');
    expect(await screen.findByText('No item matches')).toBeInTheDocument();
  });

  it('searches by the category or company name too', async () => {
    const user = userEvent.setup();
    show(<ViewItemsPage />);
    await screen.findByText('T Shirt Polo');
    await user.type(screen.getByLabelText(/search by name, code, category or company/i), 'walton');
    expect(await screen.findByText('Walton Led Light')).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByText('T Shirt Polo')).not.toBeInTheDocument());
  });

  it('the Show only chips filter by the flag', async () => {
    const user = userEvent.setup();
    show(<ViewItemsPage />);
    await screen.findByText('T Shirt Polo');
    await user.click(screen.getByLabelText('IMEI'));
    expect(await screen.findByText('A4Tech Keybord')).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByText('T Shirt Polo')).not.toBeInTheDocument());
  });

  it('says what went wrong and tries again on request', async () => {
    api.failNext('/products', 500, 'internal', 'Something went wrong');
    const user = userEvent.setup();
    show(<ViewItemsPage />);
    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong');
    await user.click(screen.getByRole('button', { name: /try again/i }));
    expect(await screen.findByText('T Shirt Polo')).toBeInTheDocument();
  });

  it('an empty shop is told how to start', async () => {
    api.products.length = 0;
    show(<ViewItemsPage />);
    expect(await screen.findByText(/no items yet/i)).toBeInTheDocument();
  });
});

describe('Category setup', () => {
  it('adds a category through the server and lists it first', async () => {
    const user = userEvent.setup();
    show(<NamedSetupPage kind="category" />);
    await screen.findByText('Perfume');
    await user.type(screen.getByLabelText(/category name/i), 'Gadgets');
    await user.click(screen.getByRole('button', { name: /^add$/i }));
    expect(await screen.findByText('Gadgets')).toBeInTheDocument();
    expect(api.groups.some((g) => g.name === 'Gadgets' && g.kind === 'category')).toBe(true);
  });

  it('shows the server\'s message for a name that exists', async () => {
    const user = userEvent.setup();
    show(<NamedSetupPage kind="category" />);
    await screen.findByText('Perfume');
    await user.type(screen.getByLabelText(/category name/i), 'perfume');
    await user.click(screen.getByRole('button', { name: /^add$/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/already exists/i);
  });

  it('renames the chosen entry', async () => {
    const user = userEvent.setup();
    show(<NamedSetupPage kind="unit" />);
    await user.click(await screen.findByRole('button', { name: 'Box' }));
    await user.clear(screen.getByLabelText(/unit name/i));
    await user.type(screen.getByLabelText(/unit name/i), 'Carton');
    await user.click(screen.getByRole('button', { name: /submit/i }));
    expect(await screen.findByRole('button', { name: 'Carton' })).toBeInTheDocument();
    expect(api.groups.some((g) => g.name === 'Carton')).toBe(true);
  });

  it('will not delete an entry that items use, and says why', async () => {
    const user = userEvent.setup();
    show(<NamedSetupPage kind="category" />);
    await user.click(await screen.findByRole('button', { name: 'Shirt' }));
    await user.click(screen.getByRole('button', { name: /delete/i }));
    expect(await screen.findByText(/used by items/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Shirt' })).toBeInTheDocument();
  });

  it('deletes an unused entry', async () => {
    const user = userEvent.setup();
    show(<NamedSetupPage kind="unit" />);
    await user.click(await screen.findByRole('button', { name: 'Box' }));
    await user.click(screen.getByRole('button', { name: /delete/i }));
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Box' })).not.toBeInTheDocument());
  });
});

describe('Sub Category and Purchase From', () => {
  it('a sub category is added under a chosen category and shows that category', async () => {
    const user = userEvent.setup();
    show(<NamedSetupPage kind="subcategory" />);
    expect(await screen.findByText('Lycra')).toBeInTheDocument();
    await user.type(screen.getByLabelText(/sub category name/i), 'Cotton');
    await user.click(screen.getByRole('button', { name: /submit/i }));
    expect(await screen.findByText(/choose the category first/i)).toBeInTheDocument();
    await user.selectOptions(screen.getByRole('combobox', { name: /^category/i }), 'Shirt');
    await user.click(screen.getByRole('button', { name: /submit/i }));
    expect(await screen.findByRole('button', { name: /cotton/i })).toBeInTheDocument();
    const made = api.groups.find((g) => g.name === 'Cotton')!;
    expect(made).toMatchObject({ kind: 'subcategory', parentId: api.groups.find((g) => g.name === 'Shirt')!.id });
  });

  it('Purchase From keeps the places you buy from', async () => {
    const user = userEvent.setup();
    show(<NamedSetupPage kind="supplier" />);
    expect(await screen.findByText('ABC House')).toBeInTheDocument();
    await user.type(screen.getByLabelText(/purchase from/i), 'XYZ Traders');
    await user.click(screen.getByRole('button', { name: /submit/i }));
    expect(await screen.findByText('XYZ Traders')).toBeInTheDocument();
    expect(api.groups.some((g) => g.kind === 'supplier' && g.name === 'XYZ Traders')).toBe(true);
  });

  it('the item form offers only the sub categories of the chosen category, and saves them with Purchase From', async () => {
    const user = userEvent.setup();
    show(<AddItemPage />, '/add-item');
    await screen.findByDisplayValue('I100001');
    const sub = screen.getByRole('combobox', { name: /^sub category/i });
    expect(sub).toBeDisabled();
    await user.type(screen.getByLabelText(/^item name/i), 'Lycra roll');
    await user.selectOptions(screen.getByRole('combobox', { name: /^category/i }), 'Food');
    expect(within(sub).queryByRole('option', { name: 'Lycra' })).not.toBeInTheDocument();
    await user.selectOptions(screen.getByRole('combobox', { name: /^category/i }), 'Shirt');
    await user.selectOptions(sub, 'Lycra');
    await user.selectOptions(screen.getByRole('combobox', { name: /^purchase from/i }), 'ABC House');
    await user.selectOptions(screen.getByRole('combobox', { name: /^company/i }), 'Apple');
    await user.selectOptions(screen.getByRole('combobox', { name: /^department/i }), 'Food');
    await user.selectOptions(screen.getByRole('combobox', { name: /^unit/i }), 'Pcs');
    await user.type(screen.getByLabelText(/^purchase price/i), '10');
    await user.type(screen.getByLabelText(/^sales price/i), '15');
    await user.click(screen.getByRole('button', { name: /submit item/i }));
    await waitFor(() => expect(api.products[0]?.name).toBe('Lycra roll'));
    expect(api.products[0]).toMatchObject({
      subcategoryId: api.groups.find((g) => g.name === 'Lycra')!.id,
      supplierId: api.groups.find((g) => g.name === 'ABC House')!.id,
    });
  });

  it('the list shows who an item is bought from', async () => {
    api.products.find((p) => p.code === 'I126183')!.supplierId = api.groups.find((g) => g.name === 'ABC House')!.id;
    show(<ViewItemsPage />);
    expect(await screen.findByText('ABC House')).toBeInTheDocument();
  });
});

describe('Add Item', () => {
  const fill = async (user: ReturnType<typeof userEvent.setup>, name: string) => {
    await screen.findByDisplayValue('I100001');
    await user.type(screen.getByLabelText(/^item name/i), name);
    await user.selectOptions(screen.getByRole('combobox', { name: /^category/i }), 'Food');
    await user.selectOptions(screen.getByRole('combobox', { name: /^company/i }), 'Apple');
    await user.selectOptions(screen.getByRole('combobox', { name: /^department/i }), 'Food');
    await user.selectOptions(screen.getByRole('combobox', { name: /^unit/i }), 'Pcs');
    await user.type(screen.getByLabelText(/^purchase price/i), '10.5');
    await user.type(screen.getByLabelText(/^sales price/i), '15');
  };

  it('starts with the code the server proposes and saves the prices in poisha', async () => {
    const user = userEvent.setup();
    show(<AddItemPage />, '/add-item');
    await fill(user, 'Test item');
    await user.click(screen.getByRole('button', { name: /submit item/i }));
    await waitFor(() => expect(api.products[0]?.name).toBe('Test item'));
    expect(api.products[0]).toMatchObject({ code: 'I100001', purchasePrice: 1050, salesPrice: 1500 });
    expect(await screen.findByText(/item I100001 saved/i)).toBeInTheDocument();
  });

  it('uploads the chosen picture when the item is saved, and only then', async () => {
    const user = userEvent.setup();
    show(<AddItemPage />, '/add-item');
    await fill(user, 'With picture');
    await user.upload(screen.getByLabelText('Item Picture'), new File(['png'], 'polo.png', { type: 'image/png' }));
    expect(api.calls.some((c) => c.path === '/files/images')).toBe(false);
    await user.click(screen.getByRole('button', { name: /submit item/i }));
    await waitFor(() => expect(api.products[0]?.name).toBe('With picture'));
    expect(api.products[0]?.imageUrl).toMatch(/^https:\/\/test\.public\.blob\.vercel-storage\.com\//);
  });

  it('shows the server\'s words for a code that is taken', async () => {
    const user = userEvent.setup();
    show(<AddItemPage />, '/add-item');
    await fill(user, 'Another');
    await user.click(screen.getByLabelText(/if you have barcode/i));
    await user.type(screen.getByLabelText(/item code\/barcode/i), 'i126183');
    await user.click(screen.getByRole('button', { name: /submit item/i }));
    expect(await screen.findAllByRole('alert')).not.toHaveLength(0);
    expect(screen.getByText(/already used by another item/i)).toBeInTheDocument();
  });

  it('says which field is wrong', async () => {
    const user = userEvent.setup();
    show(<AddItemPage />, '/add-item');
    await screen.findByDisplayValue('I100001');
    await user.click(screen.getByRole('button', { name: /submit item/i }));
    expect((await screen.findAllByRole('alert')).length).toBeGreaterThan(0);
  });

  it('opens the item to edit, keeps the code read only, and saves the change', async () => {
    const user = userEvent.setup();
    show(<AddItemPage />, `/add-item?id=${idOf('I126183')}`);
    expect(await screen.findByRole('heading', { name: 'Edit Item' })).toBeInTheDocument();
    expect(screen.getByLabelText(/item code\/barcode/i)).toHaveValue('I126183');
    expect(screen.getByLabelText(/item code\/barcode/i)).toHaveAttribute('readonly');
    expect(screen.getByLabelText(/^sales price/i)).toHaveValue(1250);
    const name = screen.getByLabelText(/^item name/i);
    await user.clear(name);
    await user.type(name, 'T Shirt Polo Blue');
    await user.click(screen.getByRole('button', { name: /update item/i }));
    await waitFor(() => expect(api.products.find((p) => p.code === 'I126183')?.name).toBe('T Shirt Polo Blue'));
  });

  it('a missing item to edit shows an error', async () => {
    show(<AddItemPage />, '/add-item?id=nope');
    expect((await screen.findAllByRole('alert'))[0]).toBeInTheDocument();
  });
});

describe('Barcode Generator', () => {
  it('fills the item details when an item is scanned and adds a row to the list', async () => {
    const user = userEvent.setup();
    show(<BarcodeGeneratorPage />);
    await user.type(screen.getByLabelText('Scan Barcode'), 'I126183{Enter}');
    await waitFor(() => expect(screen.getByLabelText('Item Name')).toHaveValue('T Shirt Polo'));
    expect(within(screen.getByLabelText('Labels to print')).getByText('T Shirt Polo')).toBeInTheDocument();
  });

  it('says so when the code is unknown', async () => {
    const user = userEvent.setup();
    show(<BarcodeGeneratorPage />);
    await user.type(screen.getByLabelText('Scan Barcode'), 'nope{Enter}');
    expect(await screen.findByText(/no item has the code nope/i)).toBeInTheDocument();
  });

  it('finds an item by a part of its name and keeps the saved design for the shop', async () => {
    const user = userEvent.setup();
    show(<BarcodeGeneratorPage />);
    await user.type(screen.getByLabelText('Search Item'), 'polo');
    await user.click(await screen.findByRole('option', { name: /t shirt polo/i }).then((o) => within(o).getByRole('button')));
    expect(screen.getByLabelText('Item Code')).toHaveValue('I126183');
    await waitFor(() => expect(screen.getByLabelText('Branch name on label')).toHaveValue('Rahim Electronics'));
    await user.click(screen.getByRole('button', { name: /department/i }));
    await user.click(screen.getByRole('button', { name: /save \(font \+ options\)/i }));
    await waitFor(() => expect(api.labelDesign?.lines.department).toBe(true));
  });

  it('shows the sheet maths from the margins', () => {
    show(<BarcodeGeneratorPage />);
    expect(screen.getByText(/44 labels/)).toBeInTheDocument();
  });
});

describe('Transfer Item', () => {
  it('shows the invoice number from the server and asks for the items', async () => {
    const user = userEvent.setup();
    show(<TransferItemPage />);
    await waitFor(() => expect((screen.getByLabelText(/invoice number/i) as HTMLInputElement).value).toMatch(/^T-/));
    await user.click(screen.getByRole('button', { name: /submit transfer/i }));
    expect(await screen.findByText(/choose the item to transfer from/i)).toBeInTheDocument();
  });

  it('moves stock out of one item and into the other', async () => {
    const user = userEvent.setup();
    show(<TransferItemPage />);
    const scans = screen.getAllByLabelText('Scan Barcode');
    await user.type(scans[0]!, 'I126183{Enter}');
    await user.type(scans[1]!, 'I1218177{Enter}');
    await waitFor(() => expect(screen.getAllByLabelText(/^item name/i)[1]).toHaveValue('cake'));
    await user.type(screen.getByLabelText(/^transfer qty/i), '2');
    await user.type(screen.getByLabelText(/^receive qty/i), '5');
    await user.click(screen.getByRole('button', { name: /submit transfer/i }));
    await waitFor(() => expect(api.transfers).toHaveLength(1));
    expect(api.products.find((p) => p.code === 'I126183')!.stock).toBe(10);
    expect(api.products.find((p) => p.code === 'I1218177')!.stock).toBe(13);
    expect(api.transfers[0]).toMatchObject({ outQty: 2, inQty: 5, outPrice: 59000, inPrice: 40000 });
  });

  it('shows the server\'s message when the request is refused', async () => {
    const user = userEvent.setup();
    show(<TransferItemPage />);
    const scans = screen.getAllByLabelText('Scan Barcode');
    await user.type(scans[0]!, 'I126183{Enter}');
    await user.type(scans[1]!, 'I126183{Enter}');
    await waitFor(() => expect(screen.getAllByLabelText(/^item name/i)[1]).toHaveValue('T Shirt Polo'));
    await user.type(screen.getByLabelText(/^transfer qty/i), '1');
    await user.type(screen.getByLabelText(/^receive qty/i), '1');
    await user.click(screen.getByRole('button', { name: /submit transfer/i }));
    expect(await screen.findByText(/two different items/i)).toBeInTheDocument();
  });
});

describe('IMEI Check', () => {
  it('lists the serial numbers the server holds and filters them', async () => {
    const user = userEvent.setup();
    show(<ImeiCheckPage />);
    expect(await screen.findByText('5848784')).toBeInTheDocument();
    await user.type(screen.getByLabelText('Search Here'), 'zzzz');
    expect(await screen.findByText(/no imei found/i)).toBeInTheDocument();
  });

  it('changes a serial and shows the new one in the list', async () => {
    const user = userEvent.setup();
    show(<ImeiCheckPage />);
    await screen.findByText('1111111');
    await user.type(screen.getByLabelText('Search Serial IMEI Here'), '1111');
    await user.click(await screen.findByRole('button', { name: /1111111/ }));
    expect(screen.getByLabelText('Current IMEI')).toHaveValue('1111111');
    await user.type(screen.getByLabelText('New IMEI'), '2222222');
    await user.click(screen.getByRole('button', { name: /change/i }));
    expect(await screen.findByText('2222222', { selector: 'span' })).toBeInTheDocument();
    expect(api.imeis.some((r) => r.serial === '2222222')).toBe(true);
  });

  it('shows the message when the serial exists', async () => {
    const user = userEvent.setup();
    show(<ImeiCheckPage />);
    await screen.findByText('1111111');
    await user.type(screen.getByLabelText('Search Serial IMEI Here'), '1111');
    await user.click(await screen.findByRole('button', { name: /1111111/ }));
    await user.type(screen.getByLabelText('New IMEI'), '5848784');
    await user.click(screen.getByRole('button', { name: /change/i }));
    expect(await screen.findByText(/already exists/i)).toBeInTheDocument();
  });
});

describe('Barcode Change', () => {
  it('changes the code of the scanned item and adds a line to the history', async () => {
    const user = userEvent.setup();
    show(<BarcodeChangePage />);
    await user.type(screen.getByLabelText('Scan Barcode'), 'I126183{Enter}');
    await waitFor(() => expect(screen.getByLabelText('Current Item Code')).toHaveValue('I126183'));
    await user.type(screen.getByLabelText('New Item Code'), 'BRAND-NEW');
    await user.click(screen.getByRole('button', { name: /change barcode/i }));
    await waitFor(() => expect(screen.getByLabelText('Current Item Code')).toHaveValue('BRAND-NEW'));
    expect(api.products.find((p) => p.name === 'T Shirt Polo')?.code).toBe('BRAND-NEW');
    expect((await screen.findAllByText('BRAND-NEW')).length).toBeGreaterThan(0);
    expect(screen.getAllByText('I126183').length).toBeGreaterThan(0);
  });

  it('shows the message for a code another item has', async () => {
    const user = userEvent.setup();
    show(<BarcodeChangePage />);
    await user.type(screen.getByLabelText('Scan Barcode'), 'I126183{Enter}');
    await waitFor(() => expect(screen.getByLabelText('Current Item Code')).toHaveValue('I126183'));
    await user.type(screen.getByLabelText('New Item Code'), 'I1218177');
    await user.click(screen.getByRole('button', { name: /change barcode/i }));
    expect(await screen.findByText(/already used by another item/i)).toBeInTheDocument();
  });

  it('asks for an item first', async () => {
    const user = userEvent.setup();
    show(<BarcodeChangePage />);
    await user.click(screen.getByRole('button', { name: /change barcode/i }));
    expect(await screen.findByText(/choose an item first/i)).toBeInTheDocument();
  });
});

describe('Offer & Discount', () => {
  it('shows the discount amount from the percent and saves the offer on the server', async () => {
    const user = userEvent.setup();
    show(<OfferDiscountPage />);
    await user.type(screen.getByLabelText('Scan Barcode'), 'I126183{Enter}');
    await waitFor(() => expect(screen.getByLabelText('Item Code')).toHaveValue('I126183'));
    await user.type(screen.getByLabelText(/discount \(%\)/i), '10');
    expect(screen.getByLabelText('Discount Amount')).toHaveValue('125.00');
    await user.click(screen.getByRole('button', { name: /submit discount/i }));
    await waitFor(() => expect(api.discounts).toHaveLength(1));
    expect(api.discounts[0]).toMatchObject({ percent: 10, amount: 12500 });
  });

  it('says Value Wise is not built and refuses to save it', async () => {
    const user = userEvent.setup();
    show(<OfferDiscountPage />);
    await user.click(screen.getByRole('button', { name: /value wise/i }));
    expect(screen.getByText(/not in the design pictures/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /submit discount/i }));
    expect(await screen.findByText(/value wise offers are not in the design yet/i)).toBeInTheDocument();
  });
});
