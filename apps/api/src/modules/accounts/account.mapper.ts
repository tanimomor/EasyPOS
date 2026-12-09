import type { AccountItemDto, CashAdjustmentDto, CashTransferDto, ItemWiseDto, OtherBillDto, VoucherDto, VoucherLineOutDto } from '@easypos/shared';
import type { AccountItemRow } from './account-item.repository';
import type { CashAdjustmentRow, CashTransferRow } from './cash.repository';
import type { ItemWiseRow } from './item-wise.repository';
import type { OtherBillRow } from './other-bill.repository';
import type { VoucherRow } from './voucher.repository';

export const toAccountItemDto = (row: AccountItemRow): AccountItemDto => ({
  id: row.id,
  itemId: row.itemId,
  name: row.name,
  type: row.type,
  group: row.group,
  opening: row.opening,
  amount: row.amount,
  remindDays: row.remindDays,
  active: row.active,
  auto: row.auto,
  createdAt: row.createdAt.toISOString(),
});

export const toVoucherDto = (row: VoucherRow): VoucherDto => ({
  id: row.id,
  invoice: row.invoice,
  direction: row.direction,
  date: row.date,
  invoiceType: row.invoiceType,
  payType: row.payType,
  bankName: row.bankName,
  note: row.note,
  cash: row.cash,
  total: row.total,
  itemNames: row.itemNames,
  lines: row.lines as VoucherLineOutDto[],
  entry: row.entryBy,
  createdAt: row.createdAt.toISOString(),
});

export const toItemWiseDto = (row: ItemWiseRow): ItemWiseDto => ({
  id: row.id,
  invoice: row.invoice,
  direction: row.direction,
  date: row.date,
  clientCode: row.clientCode,
  clientName: row.clientName,
  address: row.address,
  mobile: row.mobile,
  itemCode: row.itemCode,
  itemName: row.itemName,
  mode: row.mode,
  amount: row.amount,
  discount: row.discount,
  profit: row.profit,
  remarks: row.remarks,
  entry: row.entryBy,
  createdAt: row.createdAt.toISOString(),
});

export const toOtherBillDto = (row: OtherBillRow): OtherBillDto => ({
  id: row.id,
  invoice: row.invoice,
  date: row.date,
  name: row.name,
  address: row.address,
  mobile: row.mobile,
  remarks: row.remarks,
  cash: row.cash,
  total: row.total,
  due: row.due,
  lines: row.lines as VoucherLineOutDto[],
  entry: row.entryBy,
  createdAt: row.createdAt.toISOString(),
});

export const toCashTransferDto = (row: CashTransferRow): CashTransferDto => ({
  id: row.id,
  invoice: row.invoice,
  date: row.date,
  fromBranch: row.fromBranch,
  toBranch: row.toBranch,
  amount: row.amount,
  entry: row.entryBy,
  createdAt: row.createdAt.toISOString(),
});

export const toCashAdjustmentDto = (row: CashAdjustmentRow, employeeName: string, branchId: string, branchName: string): CashAdjustmentDto => ({
  id: row.id,
  invoice: row.invoice,
  date: row.date,
  short: row.short,
  excess: row.excess,
  employeeId: row.employeeId,
  employeeName,
  branchId,
  branchName,
  createdAt: row.createdAt.toISOString(),
});
