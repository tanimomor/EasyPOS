import type {
  AssetDisposalDto,
  AssetDto,
  AssetMaintenanceDto,
  BankDto,
  BankEntryDirection,
  BankEntryDto,
  CheckEntryDirection,
  CheckEntryDto,
  CreateAssetDisposalDto,
  CreateAssetDto,
  CreateAssetMaintenanceDto,
  CreateBankEntryDto,
  CreateCheckEntryDto,
  CreatePendingCheckDto,
  Page,
  PendingCheckDto,
} from '@easypos/shared';
import { http } from '@/shared/api/http';
import { createApiCollection } from '@/shared/lib/api-collection';
import { toPoisha, toTaka } from '@/shared/lib/money';

/** Every collection of Bank lives here, so moving a screen to the API changes this file only. */

export type BankInfo = {
  id: string;
  type: string;
  group: string;
  accountName: string;
  accountNo: string;
  address: string;
  knownPerson: string;
  designation: string;
  mobile: string;
  opening: number | '';
  /** Opening balance, plus every receive, minus every payment and charge. From the server, never computed here. */
  balance: number;
  isDefault: boolean;
  active: boolean;
};

const bankOf = (d: BankDto): BankInfo => ({ ...d, opening: toTaka(d.opening), balance: toTaka(d.balance) });
const bankBody = (b: Partial<BankInfo>) => ({ ...b, opening: b.opening === undefined ? undefined : toPoisha(Number(b.opening) || 0), balance: undefined });

export const banks = createApiCollection<BankInfo>('banks', {
  list: async (page, limit) => {
    const p = await http.get<Page<BankDto>>('/banks', { page, limit });
    return { ...p, items: p.items.map(bankOf) };
  },
  create: async (row) => bankOf(await http.post<BankDto>('/banks', bankBody(row))),
  update: async (id, patch) => bankOf(await http.patch<BankDto>(`/banks/${id}`, bankBody(patch))),
});

/** A bank payment, a bank receive or a bank charge: money moving through one bank account. Never changed once saved. */
export type BankMove = {
  id: string;
  invoice: string;
  date: string;
  bankId: string;
  bankName: string;
  accountNo: string;
  address: string;
  payMode: string;
  amount: number | '';
  remarks: string;
  chargeType: string;
  entry: string;
};

const moveOf = (d: BankEntryDto): BankMove => ({ ...d, invoice: d.invoiceNo, amount: toTaka(d.amount) });
const moveBody = (m: Omit<BankMove, 'id'>): CreateBankEntryDto => ({ date: m.date, bankId: m.bankId, payMode: m.payMode as CreateBankEntryDto['payMode'], amount: toPoisha(Number(m.amount) || 0), remarks: m.remarks, chargeType: m.chargeType });

const moveCollection = (path: 'bank-receives' | 'bank-payments' | 'bank-charges') =>
  createApiCollection<BankMove>(path, {
    list: async (page, limit) => {
      const p = await http.get<Page<BankEntryDto>>(`/${path}`, { page, limit });
      return { ...p, items: p.items.map(moveOf) };
    },
    create: async (row) => moveOf(await http.post<BankEntryDto>(`/${path}`, moveBody(row))),
  });
export const bankPayments = moveCollection('bank-payments');
export const bankReceives = moveCollection('bank-receives');
export const bankCharges = moveCollection('bank-charges');

export type PendingCheck = { id: string; voucher: string; date: string; name: string; mobile: string; checkNo: string; issueDate: string; type: string; amount: number | '' };

const pendingOf = (d: PendingCheckDto): PendingCheck => ({ ...d, amount: toTaka(d.amount) });
const pendingBody = (p: Partial<PendingCheck>): Partial<CreatePendingCheckDto> => ({ ...p, type: p.type as CreatePendingCheckDto['type'], amount: p.amount === undefined ? undefined : toPoisha(Number(p.amount) || 0) });

export const pendingChecks = createApiCollection<PendingCheck>('pending-checks', {
  list: async (page, limit) => {
    const r = await http.get<Page<PendingCheckDto>>('/pending-checks', { page, limit });
    return { ...r, items: r.items.map(pendingOf) };
  },
  create: async (row) => pendingOf(await http.post<PendingCheckDto>('/pending-checks', pendingBody(row))),
  update: async (id, patch) => pendingOf(await http.patch<PendingCheckDto>(`/pending-checks/${id}`, pendingBody(patch))),
  remove: (id) => http.delete(`/pending-checks/${id}`),
});

/** A pending check paid out or received: cash, or through one of the shop's banks. */
export type CheckMove = {
  id: string;
  voucher: string;
  date: string;
  clientCode: string;
  name: string;
  address: string;
  mobile: string;
  checkNo: string;
  balance: number | '';
  mode: string;
  bankId: string;
  bankName: string;
  amount: number | '';
  note: string;
};

const checkMoveOf = (d: CheckEntryDto): CheckMove => ({ ...d, bankId: d.bankId ?? '', balance: toTaka(d.balance), amount: toTaka(d.amount) });
const checkMoveBody = (m: Partial<CheckMove>): Partial<CreateCheckEntryDto> => ({ ...m, mode: m.mode as CreateCheckEntryDto['mode'], bankId: m.bankId || null, amount: m.amount === undefined ? undefined : toPoisha(Number(m.amount) || 0) });

const checkMoveCollection = (path: 'check-receives' | 'check-payments') =>
  createApiCollection<CheckMove>(path, {
    list: async (page, limit) => {
      const p = await http.get<Page<CheckEntryDto>>(`/${path}`, { page, limit });
      return { ...p, items: p.items.map(checkMoveOf) };
    },
    create: async (row) => checkMoveOf(await http.post<CheckEntryDto>(`/${path}`, checkMoveBody(row))),
    update: async (id, patch) => checkMoveOf(await http.patch<CheckEntryDto>(`/${path}/${id}`, checkMoveBody(patch))),
  });
export const checkPayments = checkMoveCollection('check-payments');
export const checkReceives = checkMoveCollection('check-receives');

export const BANK_TYPES = ['Bank/Card', 'Owner', 'Borrower & Lender'];
export const BANK_PAY_MODES = ['Cash', 'Cheque', 'Online', 'Mobile Banking'];
export const CHARGE_TYPES = ['Annual Fee', 'SMS Charge', 'Excise Duty', 'Service Charge', 'Other'];
export const CHECK_TYPES = ['Receive', 'Send'];

/** The balance the server already worked out; kept for screens that only have the bank row. */
export function bankBalance(bank: BankInfo) {
  return bank.balance;
}

export type Asset = {
  id: string;
  code: string;
  name: string;
  category: string;
  qty: number | '';
  brand: string;
  serial: string;
  purchaseDate: string;
  responsible: string;
  location: string;
  payMode: string;
  cost: number | '';
  depreciation: number | '';
  salvage: number | '';
  remarks: string;
  photo: string;
  document: string;
  /** Active, Sold, Scrapped or Written Off. */
  status: string;
  invoice: string;
  entry: string;
};

const assetOf = (d: AssetDto): Asset => ({ ...d, cost: toTaka(d.cost), salvage: toTaka(d.salvage) });
const assetBody = (a: Partial<Asset>): Partial<CreateAssetDto> => ({
  ...a,
  payMode: a.payMode as CreateAssetDto['payMode'],
  qty: a.qty === undefined ? undefined : Number(a.qty) || 1,
  cost: a.cost === undefined ? undefined : toPoisha(Number(a.cost) || 0),
  depreciation: a.depreciation === undefined ? undefined : Number(a.depreciation) || 0,
  salvage: a.salvage === undefined ? undefined : toPoisha(Number(a.salvage) || 0),
});

export const assets = createApiCollection<Asset>('assets', {
  list: async (page, limit) => {
    const p = await http.get<Page<AssetDto>>('/assets', { page, limit });
    return { ...p, items: p.items.map(assetOf) };
  },
  create: async (row) => assetOf(await http.post<AssetDto>('/assets', assetBody(row))),
  update: async (id, patch) => assetOf(await http.patch<AssetDto>(`/assets/${id}`, assetBody(patch))),
});

export type AssetMaintenance = { id: string; invoice: string; date: string; assetId: string; assetCode: string; assetName: string; vendor: string; work: string; payMode: string; amount: number | ''; remarks: string; entry: string };

const maintenanceOf = (d: AssetMaintenanceDto): AssetMaintenance => ({ ...d, amount: toTaka(d.amount) });
const maintenanceBody = (m: Omit<AssetMaintenance, 'id'>): CreateAssetMaintenanceDto => ({ date: m.date, assetId: m.assetId, vendor: m.vendor, work: m.work, payMode: m.payMode as CreateAssetMaintenanceDto['payMode'], amount: toPoisha(Number(m.amount) || 0), remarks: m.remarks });

export const assetMaintenance = createApiCollection<AssetMaintenance>('asset-maintenance', {
  list: async (page, limit) => {
    const p = await http.get<Page<AssetMaintenanceDto>>('/assets/maintenance', { page, limit });
    return { ...p, items: p.items.map(maintenanceOf) };
  },
  create: async (row) => maintenanceOf(await http.post<AssetMaintenanceDto>('/assets/maintenance', maintenanceBody(row))),
  remove: (id) => http.delete(`/assets/maintenance/${id}`),
});

export type AssetDisposal = { id: string; invoice: string; date: string; assetId: string; assetCode: string; assetName: string; type: string; buyer: string; receiveMode: string; bookValue: number; amount: number | ''; gain: number; remarks: string; entry: string };

const disposalOf = (d: AssetDisposalDto): AssetDisposal => ({ ...d, bookValue: toTaka(d.bookValue), amount: toTaka(d.amount), gain: toTaka(d.gain) });
const disposalBody = (m: Omit<AssetDisposal, 'id'>): CreateAssetDisposalDto => ({ date: m.date, assetId: m.assetId, type: m.type as CreateAssetDisposalDto['type'], buyer: m.buyer, receiveMode: m.receiveMode as CreateAssetDisposalDto['receiveMode'], amount: toPoisha(Number(m.amount) || 0), remarks: m.remarks });

export const assetDisposals = createApiCollection<AssetDisposal>('asset-disposals', {
  list: async (page, limit) => {
    const p = await http.get<Page<AssetDisposalDto>>('/assets/disposals', { page, limit });
    return { ...p, items: p.items.map(disposalOf) };
  },
  create: async (row) => disposalOf(await http.post<AssetDisposalDto>('/assets/disposals', disposalBody(row))),
});

export const ASSET_CATEGORIES = ['Furniture & Fixture', 'Computer & IT', 'Electronics', 'Vehicle', 'Machinery', 'Office Equipment'];

const DAY = 86400000;
/** The cost less its depreciation up to a date: the yearly percent of the cost, counted by day, never below the salvage value. A pure, local echo of what the server works out for "today"; this one can also look at a past or future date for reports. */
export function bookValue(a: Pick<Asset, 'cost' | 'depreciation' | 'salvage' | 'purchaseDate'>, asOf: string) {
  const cost = Number(a.cost) || 0;
  const days = Math.max(0, Math.round((Date.parse(asOf) - Date.parse(a.purchaseDate)) / DAY));
  const lost = (cost * (Number(a.depreciation) || 0) * days) / 100 / 365;
  return Math.round(Math.max(Number(a.salvage) || 0, cost - lost) * 100) / 100;
}
