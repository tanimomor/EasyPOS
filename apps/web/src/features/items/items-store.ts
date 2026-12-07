import { create } from 'zustand';
import { isoDate } from '@/shared/lib/format';
import { fail, ok, type Result } from '@/shared/lib/result';
import { makeRef } from '@/shared/lib/ref';
import { BARCODE_CHANGES, CATEGORIES, COMPANIES, DEFAULT_LABEL_DESIGN, DEPARTMENTS, FIRST_NEW_CODE_NUMBER, IMEIS, ITEMS, UNITS } from './mock-data';
import type { BarcodeChange, DiscountOffer, ImeiRecord, Item, LabelDesign, Named, NamedKind, Transfer } from './types';


export const NAMED_LISTS = { category: 'categories', department: 'departments', company: 'companies', unit: 'units' } as const;
const ITEM_FIELD = { category: 'categoryId', department: 'departmentId', company: 'companyId', unit: 'unitId' } as const;
export const NAMED_LABEL: Record<NamedKind, string> = { category: 'Category', department: 'Department', company: 'Company', unit: 'Unit' };

export interface ItemDraft {
  code: string;
  name: string;
  description: string;
  categoryId: string;
  companyId: string;
  departmentId: string;
  unitId: string;
  purchasePrice: number;
  salesPrice: number;
  wholesalePrice: number;
  active: boolean;
  expireDate: boolean;
  boxOrPack: boolean;
  warranty: boolean;
  nonCountStock: boolean;
  imei: boolean;
  yard: boolean;
  vehicle: boolean;
  color: boolean;
}

interface Data {
  items: Item[];
  categories: Named[];
  departments: Named[];
  companies: Named[];
  units: Named[];
  imeis: ImeiRecord[];
  barcodeChanges: BarcodeChange[];
  transfers: Transfer[];
  discounts: DiscountOffer[];
  labelDesign: LabelDesign;
  nextCodeNumber: number;
  idCounter: number;
}

interface Actions {
  /** The code the next item gets when it is not given a barcode. */
  nextCode: () => string;
  addItem: (draft: ItemDraft) => Result<Item>;
  /** Change an item's details. Its code stays: that is Item Barcode Change's job. */
  updateItem: (id: string, draft: ItemDraft) => Result<Item>;
  addNamed: (kind: NamedKind, name: string) => Result<Named>;
  renameNamed: (kind: NamedKind, id: string, name: string) => Result;
  removeNamed: (kind: NamedKind, id: string) => Result;
  changeItemCode: (itemId: string, newCode: string) => Result<BarcodeChange>;
  changeImei: (imeiId: string, newSerial: string) => Result;
  addTransfer: (t: Omit<Transfer, 'id' | 'invoiceNo' | 'date'>) => Result<Transfer>;
  addDiscount: (d: Omit<DiscountOffer, 'id' | 'refNo'>) => Result<DiscountOffer>;
  saveLabelDesign: (design: LabelDesign) => void;
  /** Stock moves from purchases, sales and returns: add `delta` (negative to take out). */
  adjustStock: (itemId: string, delta: number) => void;
  /** A purchase can set the prices an item is bought and sold at. */
  setPrices: (itemId: string, prices: { purchasePrice: number; salesPrice: number; wholesalePrice: number }) => void;
}

export type ItemsState = Data & Actions;

export { makeRef };

export const initialData = (): Data => ({
  items: structuredClone(ITEMS),
  categories: structuredClone(CATEGORIES),
  departments: structuredClone(DEPARTMENTS),
  companies: structuredClone(COMPANIES),
  units: structuredClone(UNITS),
  imeis: structuredClone(IMEIS),
  barcodeChanges: structuredClone(BARCODE_CHANGES),
  transfers: [],
  discounts: [],
  labelDesign: structuredClone(DEFAULT_LABEL_DESIGN),
  nextCodeNumber: FIRST_NEW_CODE_NUMBER,
  idCounter: 1000,
});

/** What is wrong with a draft, in words, or an empty string. */
const checkDraft = (draft: ItemDraft): string => {
  if (!draft.code.trim()) return 'Item Code/Barcode is required.';
  if (!draft.name.trim()) return 'Item Name is required.';
  if (!draft.categoryId) return 'Category is required.';
  if (!draft.companyId) return 'Company is required.';
  if (!draft.departmentId) return 'Department is required.';
  if (!draft.unitId) return 'Unit is required.';
  for (const [label, v] of [['Purchase Price', draft.purchasePrice], ['Sales Price', draft.salesPrice], ['Whole Sales Price', draft.wholesalePrice]] as const) {
    if (!Number.isFinite(v) || v < 0) return `${label} must be zero or more.`;
  }
  return '';
};

export const useItemsStore = create<ItemsState>((set, get) => ({
  ...initialData(),

  nextCode: () => `I${get().nextCodeNumber}`,

  addItem: (draft) => {
    const s = get();
    const bad = checkDraft(draft);
    if (bad) return fail(bad);
    const code = draft.code.trim();
    if (s.items.some((i) => i.code.toLowerCase() === code.toLowerCase())) return fail(`The code ${code} is already used by another item.`);

    const item: Item = { ...draft, code, name: draft.name.trim(), id: `item${s.idCounter}`, stock: 0, entry: 'Demo' };
    // Only a generated code uses up the counter.
    const usedGenerated = code === `I${s.nextCodeNumber}`;
    set({ items: [item, ...s.items], idCounter: s.idCounter + 1, nextCodeNumber: usedGenerated ? s.nextCodeNumber + 1 : s.nextCodeNumber });
    return ok(item);
  },

  updateItem: (id, draft) => {
    const s = get();
    const current = s.items.find((i) => i.id === id);
    if (!current) return fail('This item no longer exists.');
    const bad = checkDraft({ ...draft, code: current.code });
    if (bad) return fail(bad);
    const item: Item = { ...current, ...draft, code: current.code, name: draft.name.trim() };
    set({ items: s.items.map((i) => (i.id === id ? item : i)) });
    return ok(item);
  },

  addNamed: (kind, name) => {
    const list = NAMED_LISTS[kind];
    const clean = name.trim();
    if (!clean) return fail(`${NAMED_LABEL[kind]} Name is required.`);
    if (get()[list].some((n) => n.name.toLowerCase() === clean.toLowerCase())) return fail(`${clean} already exists.`);
    const created: Named = { id: `${kind}${get().idCounter}`, name: clean };
    set((s) => ({ [list]: [created, ...s[list]], idCounter: s.idCounter + 1 }) as Partial<Data>);
    return ok(created);
  },

  renameNamed: (kind, id, name) => {
    const list = NAMED_LISTS[kind];
    const clean = name.trim();
    if (!clean) return fail(`${NAMED_LABEL[kind]} Name is required.`);
    if (get()[list].some((n) => n.id !== id && n.name.toLowerCase() === clean.toLowerCase())) return fail(`${clean} already exists.`);
    // Items point at the id, so every item using it shows the new name at once.
    set((s) => ({ [list]: s[list].map((n) => (n.id === id ? { ...n, name: clean } : n)) }) as Partial<Data>);
    return ok(undefined);
  },

  removeNamed: (kind, id) => {
    const used = get().items.filter((i) => i[ITEM_FIELD[kind]] === id).length;
    if (used > 0) return fail(`${NAMED_LABEL[kind]} is used by ${used} item${used === 1 ? '' : 's'}, so it cannot be deleted.`);
    const list = NAMED_LISTS[kind];
    set((s) => ({ [list]: s[list].filter((n) => n.id !== id) }) as Partial<Data>);
    return ok(undefined);
  },

  changeItemCode: (itemId, newCode) => {
    const s = get();
    const item = s.items.find((i) => i.id === itemId);
    const code = newCode.trim();
    if (!item) return fail('Choose an item first.');
    if (!code) return fail('New Item Code is required.');
    if (code === item.code) return fail('The new code is the same as the current one.');
    if (s.items.some((i) => i.code.toLowerCase() === code.toLowerCase())) return fail(`The code ${code} is already used by another item.`);
    const first = s.barcodeChanges.find((b) => b.itemName === item.name)?.firstCode ?? item.code;
    const change: BarcodeChange = { id: `bc${s.idCounter}`, itemCode: code, itemName: item.name, firstCode: first, previousCode: item.code, newCode: code, entryBy: 'Demo', branch: 'Main store' };
    set({ items: s.items.map((i) => (i.id === itemId ? { ...i, code } : i)), barcodeChanges: [change, ...s.barcodeChanges], idCounter: s.idCounter + 1 });
    return ok(change);
  },

  changeImei: (imeiId, newSerial) => {
    const s = get();
    const serial = newSerial.trim();
    if (!s.imeis.some((i) => i.id === imeiId)) return fail('Choose a serial number first.');
    if (!serial) return fail('New IMEI is required.');
    if (s.imeis.some((i) => i.serial === serial)) return fail(`The IMEI ${serial} already exists.`);
    set({ imeis: s.imeis.map((i) => (i.id === imeiId ? { ...i, serial } : i)) });
    return ok(undefined);
  },

  addTransfer: (t) => {
    const s = get();
    const from = s.items.find((i) => i.id === t.fromItemId);
    const to = s.items.find((i) => i.id === t.toItemId);
    if (!from) return fail('Choose the item to transfer from.');
    if (!to) return fail('Choose the item to transfer to.');
    if (!(t.outQty > 0)) return fail('Transfer Qty must be more than zero.');
    if (!(t.inQty > 0)) return fail('Receive Qty must be more than zero.');
    if (t.outQty > from.stock) return fail(`Only ${from.stock} of ${from.name} in stock.`);
    const transfer: Transfer = { ...t, id: `tr${s.idCounter}`, invoiceNo: makeRef('T', s.transfers.length + 17), date: isoDate() };
    set({
      transfers: [transfer, ...s.transfers],
      items: s.items.map((i) => (i.id === from.id ? { ...i, stock: i.stock - t.outQty } : i)).map((i) => (i.id === to.id ? { ...i, stock: i.stock + t.inQty } : i)),
      idCounter: s.idCounter + 1,
    });
    return ok(transfer);
  },

  addDiscount: (d) => {
    const s = get();
    if (d.type === 'item' && !d.itemId) return fail('Choose the item this discount is for.');
    if (d.type === 'item' && !(d.percent > 0 || d.amount > 0)) return fail('Enter a discount.');
    if (d.fromDate && d.toDate && d.fromDate > d.toDate) return fail('From Date must not be after To Date.');
    const offer: DiscountOffer = { ...d, id: `ds${s.idCounter}`, refNo: makeRef('DI', s.discounts.length + 7) };
    set({ discounts: [offer, ...s.discounts], idCounter: s.idCounter + 1 });
    return ok(offer);
  },

  saveLabelDesign: (labelDesign) => set({ labelDesign }),

  setPrices: (itemId, prices) => set((s) => ({ items: s.items.map((i) => (i.id === itemId ? { ...i, ...prices } : i)) })),

  adjustStock: (itemId, delta) => set((s) => ({ items: s.items.map((i) => (i.id === itemId ? { ...i, stock: i.stock + delta } : i)) })),
}));

export const resetItemsStore = () => useItemsStore.setState({ ...initialData() });

export const nameOf = (list: Named[], id: string) => list.find((n) => n.id === id)?.name ?? '';
