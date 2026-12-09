import { createCollection } from '@/shared/lib/local-collection';

/** Every collection of Accounts lives here, so moving a screen to the API changes this file only. */

type Lines = Array<Record<string, string | number | boolean>>;

/** An income or expense head: "Office Rent", "Keyboard Sell". */
export type AccountItem = { id: string; itemId: number; name: string; type: string; group: string; opening: number | ''; amount: number | ''; remindDays: string; active: boolean; auto: boolean };
export const accountItems = createCollection<AccountItem>('account-items');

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
export const incomes = createCollection<Voucher>('account-incomes');
export const expenses = createCollection<Voucher>('account-expenses');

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
export const itemWiseIncomes = createCollection<ItemWise>('item-wise-incomes');
export const itemWiseExpenses = createCollection<ItemWise>('item-wise-expenses');

export type OtherBill = { id: string; invoice: string; date: string; name: string; address: string; mobile: string; remarks: string; cash: number | ''; total: number; due: number; lines: Lines; entry: string };
export const otherBills = createCollection<OtherBill>('other-bills');

export type CashTransfer = { id: string; invoice: string; date: string; fromBranch: string; toBranch: string; amount: number | ''; entry: string };
export const cashTransfers = createCollection<CashTransfer>('cash-transfers');

export type CashAdjustment = { id: string; invoice: string; date: string; short: number | ''; excess: number | ''; employeeId: string; employeeName: string; branchId: string; branchName: string };
export const cashAdjustments = createCollection<CashAdjustment>('cash-adjustments');

export const PAY_TYPES = ['Cash', 'Bank', 'bKash', 'Nagad', 'Rocket'];
export const EXPENSE_TYPES = ['Official Expense', 'Personal Expense'];
export const REMIND_DAYS = Array.from({ length: 31 }, (_, i) => String(i + 1));
