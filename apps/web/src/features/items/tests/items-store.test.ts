import { beforeEach, describe, expect, it } from 'vitest';
import { resetItemsStore, useItemsStore } from '../items-store';

const s = () => useItemsStore.getState();
const draft = () => ({
  code: 'NEW-1',
  name: 'Test item',
  description: '',
  categoryId: s().categories[0]!.id,
  companyId: s().companies[0]!.id,
  departmentId: s().departments[0]!.id,
  unitId: s().units[0]!.id,
  purchasePrice: 10,
  salesPrice: 15,
  wholesalePrice: 12,
  active: true,
  expireDate: false,
  boxOrPack: false,
  warranty: false,
  nonCountStock: false,
  imei: false,
  yard: false,
  vehicle: false,
  color: false,
});

beforeEach(() => resetItemsStore());

describe('addItem', () => {
  it('adds an item at the top of the list', () => {
    const r = s().addItem(draft());
    expect(r.ok).toBe(true);
    expect(s().items[0]?.code).toBe('NEW-1');
  });
  it('refuses a duplicate code, ignoring case', () => {
    s().addItem(draft());
    const r = s().addItem({ ...draft(), code: 'new-1' });
    expect(r).toEqual({ ok: false, error: expect.stringContaining('already used') });
  });
  it('refuses a missing name or a negative price', () => {
    expect(s().addItem({ ...draft(), name: ' ' }).ok).toBe(false);
    expect(s().addItem({ ...draft(), salesPrice: -1 }).ok).toBe(false);
  });
  it('only a generated code uses up the counter', () => {
    const before = s().nextCode();
    s().addItem(draft());
    expect(s().nextCode()).toBe(before);
    s().addItem({ ...draft(), code: before });
    expect(s().nextCode()).not.toBe(before);
  });
});

describe('updateItem', () => {
  it('changes the details but keeps the code and the stock', () => {
    const item = s().items[0]!;
    const r = s().updateItem(item.id, { ...draft(), code: 'IGNORED', name: 'Renamed item', salesPrice: 999 });
    expect(r.ok).toBe(true);
    const after = s().items.find((i) => i.id === item.id)!;
    expect(after).toMatchObject({ name: 'Renamed item', salesPrice: 999, code: item.code, stock: item.stock });
    expect(s().items).toHaveLength(useItemsStore.getState().items.length);
  });
  it('refuses a blank name', () => {
    expect(s().updateItem(s().items[0]!.id, { ...draft(), name: ' ' }).ok).toBe(false);
  });
});

describe('named lists', () => {
  it('adds, renames and refuses a duplicate', () => {
    const added = s().addNamed('category', 'Gadgets');
    expect(added.ok).toBe(true);
    expect(s().addNamed('category', 'gadgets').ok).toBe(false);
    if (added.ok) expect(s().renameNamed('category', added.value.id, 'Gizmos').ok).toBe(true);
    expect(s().categories[0]?.name).toBe('Gizmos');
  });
  it('will not delete a name that items use', () => {
    const used = s().items[0]!.categoryId;
    const r = s().removeNamed('category', used);
    expect(r.ok).toBe(false);
    expect(s().categories.some((c) => c.id === used)).toBe(true);
  });
  it('deletes an unused name', () => {
    const added = s().addNamed('unit', 'Dozen');
    if (!added.ok) throw new Error('add failed');
    expect(s().removeNamed('unit', added.value.id).ok).toBe(true);
    expect(s().units.some((u) => u.name === 'Dozen')).toBe(false);
  });
});

describe('changeItemCode', () => {
  it('changes the code and keeps the first code in the history', () => {
    const item = s().items[0]!;
    const first = item.code;
    const r = s().changeItemCode(item.id, 'CHG-1');
    expect(r.ok).toBe(true);
    expect(s().items.find((i) => i.id === item.id)?.code).toBe('CHG-1');
    expect(s().barcodeChanges[0]).toMatchObject({ firstCode: first, previousCode: first, newCode: 'CHG-1' });
  });
  it('refuses a code another item has', () => {
    const [a, b] = s().items;
    expect(s().changeItemCode(a!.id, b!.code).ok).toBe(false);
  });
});

describe('changeImei', () => {
  it('changes a serial and refuses one that exists', () => {
    const [a, b] = s().imeis;
    expect(s().changeImei(a!.id, b!.serial).ok).toBe(false);
    expect(s().changeImei(a!.id, '999000111222333').ok).toBe(true);
    expect(s().imeis.find((i) => i.id === a!.id)?.serial).toBe('999000111222333');
  });
});

describe('addTransfer', () => {
  const withStock = () => s().items.filter((i) => i.stock > 5);
  it('moves stock out of one item and into the other', () => {
    const [from, to] = withStock();
    const r = s().addTransfer({ remarks: '', fromItemId: from!.id, toItemId: to!.id, outQty: 2, outPrice: 5, inQty: 2, inPrice: 5 });
    expect(r.ok).toBe(true);
    expect(s().items.find((i) => i.id === from!.id)?.stock).toBe(from!.stock - 2);
    expect(s().items.find((i) => i.id === to!.id)?.stock).toBe(to!.stock + 2);
  });
  it('refuses more than the stock', () => {
    const [from, to] = withStock();
    const r = s().addTransfer({ remarks: '', fromItemId: from!.id, toItemId: to!.id, outQty: from!.stock + 1, outPrice: 1, inQty: 1, inPrice: 1 });
    expect(r.ok).toBe(false);
  });
});

describe('addDiscount', () => {
  it('needs an item and a discount, and a sensible date range', () => {
    const base = { fromDate: '2026-12-01', toDate: '2026-12-31', type: 'item' as const, percent: 10, amount: 5 };
    expect(s().addDiscount({ ...base, itemId: null }).ok).toBe(false);
    expect(s().addDiscount({ ...base, itemId: s().items[0]!.id, percent: 0, amount: 0 }).ok).toBe(false);
    expect(s().addDiscount({ ...base, itemId: s().items[0]!.id, fromDate: '2027-01-01' }).ok).toBe(false);
    expect(s().addDiscount({ ...base, itemId: s().items[0]!.id }).ok).toBe(true);
    expect(s().discounts).toHaveLength(1);
  });
});
