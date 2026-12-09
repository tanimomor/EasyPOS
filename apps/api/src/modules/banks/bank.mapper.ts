import type { BankDto, BankEntryDto } from '@easypos/shared';
import type { BankAccountRow } from './bank-account.repository';
import type { BankEntryRow } from './bank-entry.repository';

export const toBankDto = (row: BankAccountRow, balance: number): BankDto => ({
  id: row.id,
  type: row.type,
  group: row.group,
  accountName: row.accountName,
  accountNo: row.accountNo,
  address: row.address,
  knownPerson: row.knownPerson,
  designation: row.designation,
  mobile: row.mobile,
  opening: row.opening,
  isDefault: row.isDefault,
  active: row.active,
  balance,
  entry: row.entryBy,
  createdAt: row.createdAt.toISOString(),
});

export const toBankEntryDto = (row: BankEntryRow): BankEntryDto => ({
  id: row.id,
  invoiceNo: row.invoiceNo,
  direction: row.direction,
  date: row.date,
  bankId: row.bankId,
  bankName: row.bankName,
  accountNo: row.accountNo,
  address: row.address,
  payMode: row.payMode,
  amount: row.amount,
  remarks: row.remarks,
  chargeType: row.chargeType,
  entry: row.entryBy,
  createdAt: row.createdAt.toISOString(),
});
