import type { CheckEntryDto, PendingCheckDto } from '@easypos/shared';
import type { CheckEntryRow } from './check-entry.repository';
import type { PendingCheckRow } from './pending-check.repository';

export const toPendingCheckDto = (row: PendingCheckRow): PendingCheckDto => ({
  id: row.id,
  voucher: row.voucher,
  date: row.date,
  name: row.name,
  mobile: row.mobile,
  checkNo: row.checkNo,
  issueDate: row.issueDate,
  type: row.type,
  amount: row.amount,
  entry: row.entryBy,
  createdAt: row.createdAt.toISOString(),
});

export const toCheckEntryDto = (row: CheckEntryRow): CheckEntryDto => ({
  id: row.id,
  voucher: row.voucher,
  direction: row.direction,
  date: row.date,
  clientCode: row.clientCode,
  name: row.name,
  address: row.address,
  mobile: row.mobile,
  checkNo: row.checkNo,
  balance: row.balance,
  mode: row.mode,
  bankId: row.bankId,
  bankName: row.bankName,
  amount: row.amount,
  note: row.note,
  entry: row.entryBy,
  createdAt: row.createdAt.toISOString(),
});
