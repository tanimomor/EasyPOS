import type {
  AccountItemDto,
  CashAdjustmentDto,
  CashTransferDto,
  CreateAccountItemDto,
  CreateCashAdjustmentDto,
  CreateCashTransferDto,
  CreateItemWiseDto,
  CreateOtherBillDto,
  CreateVoucherDto,
  ItemWiseDto,
  OtherBillDto,
  Page,
  UpdateAccountItemDto,
  VoucherDto,
  VoucherLineOutDto,
} from '@easypos/shared';
import { http } from '@/shared/api/http';
import { createApiCollection } from '@/shared/lib/api-collection';
import { toPoisha, toTaka } from '@/shared/lib/money';

/** Every collection of Accounts lives here, so moving a screen to the API changes this file only. */

type Lines = Array<Record<string, string | number | boolean>>;

const lineOf = (l: VoucherLineOutDto): Record<string, string | number | boolean> => ({ name: l.name, qty: l.qty, price: toTaka(l.price), amount: toTaka(l.amount) });
const lineBody = (l: Record<string, unknown>) => ({ name: String(l.name ?? ''), qty: Number(l.qty) || 1, price: toPoisha(Number(l.price) || 0) });

/** An income or expense head: "Office Rent", "Keyboard Sell". */
export type AccountItem = { id: string; itemId: number; name: string; type: string; group: string; opening: number | ''; amount: number | ''; remindDays: string; active: boolean; auto: boolean };

const accountItemOf = (d: AccountItemDto): AccountItem => ({ ...d, opening: toTaka(d.opening), amount: toTaka(d.amount) });
const accountItemBody = (a: Partial<AccountItem>): Partial<CreateAccountItemDto> => ({ ...a, type: a.type as CreateAccountItemDto['type'], opening: a.opening === undefined ? undefined : toPoisha(Number(a.opening) || 0), amount: a.amount === undefined ? undefined : toPoisha(Number(a.amount) || 0) });

export const accountItems = createApiCollection<AccountItem>('account-items', {
  list: async (page, limit) => {
    const p = await http.get<Page<AccountItemDto>>('/account-items', { page, limit });
    return { ...p, items: p.items.map(accountItemOf) };
  },
  create: async (row) => accountItemOf(await http.post<AccountItemDto>('/account-items', accountItemBody(row))),
  update: async (id, patch) => accountItemOf(await http.patch<AccountItemDto>(`/account-items/${id}`, accountItemBody(patch))),
  remove: (id) => http.delete(`/account-items/${id}`),
});

/** An income or an expense voucher: lines of a head and an amount. */
export type Voucher = {
  id: string;
  invoice: string;
  date: string;
  invoiceType: string;
  payType: string;
  bankName: string;
  note: string;
  cash: number | '';
  total: number;
  itemNames: string;
  lines: Lines;
  entry: string;
};

const voucherOf = (d: VoucherDto): Voucher => ({ ...d, cash: toTaka(d.cash), total: toTaka(d.total), lines: d.lines.map(lineOf) });
const voucherBody = (v: Omit<Voucher, 'id'>): CreateVoucherDto => ({ date: v.date, invoiceType: v.invoiceType, payType: v.payType as CreateVoucherDto['payType'], bankName: v.bankName, note: v.note, cash: toPoisha(Number(v.cash) || 0), lines: v.lines.map(lineBody) });

const voucherCollection = (path: 'account-incomes' | 'account-expenses') =>
  createApiCollection<Voucher>(path, {
    list: async (page, limit) => {
      const p = await http.get<Page<VoucherDto>>(`/${path}`, { page, limit });
      return { ...p, items: p.items.map(voucherOf) };
    },
    create: async (row) => voucherOf(await http.post<VoucherDto>(`/${path}`, voucherBody(row))),
    remove: (id) => http.delete(`/${path}/${id}`),
  });
export const incomes = voucherCollection('account-incomes');
export const expenses = voucherCollection('account-expenses');

/** An item-wise income or expense: a client, one item, the money and whether it counts in profit. */
export type ItemWise = {
  id: string;
  invoice: string;
  date: string;
  clientCode: string;
  clientName: string;
  address: string;
  mobile: string;
  itemCode: string;
  itemName: string;
  mode: string;
  amount: number | '';
  discount: number | '';
  profit: boolean;
  remarks: string;
  entry: string;
};

const itemWiseOf = (d: ItemWiseDto): ItemWise => ({ ...d, amount: toTaka(d.amount), discount: toTaka(d.discount) });
const itemWiseBody = (r: Omit<ItemWise, 'id'>): CreateItemWiseDto => ({ date: r.date, clientCode: r.clientCode, clientName: r.clientName, address: r.address, mobile: r.mobile, itemCode: r.itemCode, itemName: r.itemName, mode: r.mode as CreateItemWiseDto['mode'], amount: toPoisha(Number(r.amount) || 0), discount: toPoisha(Number(r.discount) || 0), profit: r.profit, remarks: r.remarks });

const itemWiseCollection = (path: 'item-wise-incomes' | 'item-wise-expenses') =>
  createApiCollection<ItemWise>(path, {
    list: async (page, limit) => {
      const p = await http.get<Page<ItemWiseDto>>(`/${path}`, { page, limit });
      return { ...p, items: p.items.map(itemWiseOf) };
    },
    create: async (row) => itemWiseOf(await http.post<ItemWiseDto>(`/${path}`, itemWiseBody(row))),
    remove: (id) => http.delete(`/${path}/${id}`),
  });
export const itemWiseIncomes = itemWiseCollection('item-wise-incomes');
export const itemWiseExpenses = itemWiseCollection('item-wise-expenses');

export type OtherBill = { id: string; invoice: string; date: string; name: string; address: string; mobile: string; remarks: string; cash: number | ''; total: number; due: number; lines: Lines; entry: string };

const otherBillOf = (d: OtherBillDto): OtherBill => ({ ...d, cash: toTaka(d.cash), total: toTaka(d.total), due: toTaka(d.due), lines: d.lines.map(lineOf) });
const otherBillBody = (b: Omit<OtherBill, 'id'>): CreateOtherBillDto => ({ date: b.date, name: b.name, address: b.address, mobile: b.mobile, remarks: b.remarks, cash: toPoisha(Number(b.cash) || 0), lines: b.lines.map(lineBody) });

export const otherBills = createApiCollection<OtherBill>('other-bills', {
  list: async (page, limit) => {
    const p = await http.get<Page<OtherBillDto>>('/other-bills', { page, limit });
    return { ...p, items: p.items.map(otherBillOf) };
  },
  create: async (row) => otherBillOf(await http.post<OtherBillDto>('/other-bills', otherBillBody(row))),
});

export type CashTransfer = { id: string; invoice: string; date: string; fromBranch: string; toBranch: string; amount: number | ''; entry: string };

const cashTransferOf = (d: CashTransferDto): CashTransfer => ({ ...d, amount: toTaka(d.amount) });
const cashTransferBody = (m: Omit<CashTransfer, 'id'>): CreateCashTransferDto => ({ date: m.date, fromBranch: m.fromBranch, toBranch: m.toBranch, amount: toPoisha(Number(m.amount) || 0) });

export const cashTransfers = createApiCollection<CashTransfer>('cash-transfers', {
  list: async (page, limit) => {
    const p = await http.get<Page<CashTransferDto>>('/cash-transfers', { page, limit });
    return { ...p, items: p.items.map(cashTransferOf) };
  },
  create: async (row) => cashTransferOf(await http.post<CashTransferDto>('/cash-transfers', cashTransferBody(row))),
  remove: (id) => http.delete(`/cash-transfers/${id}`),
});

export type CashAdjustment = { id: string; invoice: string; date: string; short: number | ''; excess: number | ''; employeeId: string; employeeName: string; branchId: string; branchName: string };

const cashAdjustmentOf = (d: CashAdjustmentDto): CashAdjustment => ({ ...d, employeeId: d.employeeId ?? '', short: toTaka(d.short), excess: toTaka(d.excess) });
const cashAdjustmentBody = (a: Omit<CashAdjustment, 'id'>): CreateCashAdjustmentDto => ({ date: a.date, short: toPoisha(Number(a.short) || 0), excess: toPoisha(Number(a.excess) || 0), employeeId: a.employeeId || null });

export const cashAdjustments = createApiCollection<CashAdjustment>('cash-adjustments', {
  list: async (page, limit) => {
    const p = await http.get<Page<CashAdjustmentDto>>('/cash-adjustments', { page, limit });
    return { ...p, items: p.items.map(cashAdjustmentOf) };
  },
  create: async (row) => cashAdjustmentOf(await http.post<CashAdjustmentDto>('/cash-adjustments', cashAdjustmentBody(row))),
  remove: (id) => http.delete(`/cash-adjustments/${id}`),
});

export const PAY_TYPES = ['Cash', 'Bank', 'bKash', 'Nagad', 'Rocket'];
export const EXPENSE_TYPES = ['Official Expense', 'Personal Expense'];
export const REMIND_DAYS = Array.from({ length: 31 }, (_, i) => String(i + 1));
