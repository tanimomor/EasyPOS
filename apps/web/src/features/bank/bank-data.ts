import { createCollection } from '@/shared/lib/local-collection';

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
  isDefault: boolean;
  active: boolean;
};
export const banks = createCollection<BankInfo>('banks');

/** A bank payment, a bank receive or a bank charge: money moving through one bank account. */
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
export const bankPayments = createCollection<BankMove>('bank-payments');
export const bankReceives = createCollection<BankMove>('bank-receives');
export const bankCharges = createCollection<BankMove>('bank-charges');

export type PendingCheck = {
  id: string;
  voucher: string;
  date: string;
  name: string;
  mobile: string;
  checkNo: string;
  issueDate: string;
  type: string;
  amount: number | '';
};
export const pendingChecks = createCollection<PendingCheck>('pending-checks');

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
export const checkPayments = createCollection<CheckMove>('check-payments');
export const checkReceives = createCollection<CheckMove>('check-receives');

export const BANK_TYPES = ['Bank/Card', 'Owner', 'Borrower & Lender'];
export const BANK_PAY_MODES = ['Cash', 'Cheque', 'Online', 'Mobile Banking'];
export const CHARGE_TYPES = ['Annual Fee', 'SMS Charge', 'Excise Duty', 'Service Charge', 'Other'];
export const CHECK_TYPES = ['Receive', 'Send'];

/** What is in a bank account now: the opening, plus receives, minus payments and charges. Money stays in taka here. */
export function bankBalance(bank: BankInfo, receives: BankMove[], payments: BankMove[], charges: BankMove[]) {
  const sum = (xs: BankMove[]) => xs.filter((x) => x.bankId === bank.id).reduce((a, b) => a + (Number(b.amount) || 0), 0);
  return (Number(bank.opening) || 0) + sum(receives) - sum(payments) - sum(charges);
}
