import type { BillingDto, BillingLineOutDto, BillItemDto, BillSettingDto } from '@easypos/shared';
import type { BillItemRow } from './bill-item.repository';
import type { BillSettingRow } from './bill-setting.repository';
import type { BillingRow } from './billing.repository';

export const toBillItemDto = (row: BillItemRow): BillItemDto => ({
  id: row.id,
  code: row.code,
  name: row.name,
  price: row.price,
  description: row.description,
  active: row.active,
  entry: row.entryBy,
  createdAt: row.createdAt.toISOString(),
});

export const toBillingDto = (row: BillingRow): BillingDto => ({
  id: row.id,
  billNo: row.billNo,
  date: row.date,
  clientName: row.clientName,
  mobile: row.mobile,
  address: row.address,
  employee: row.employee,
  remarks: row.remarks,
  recurring: row.recurring,
  discountPct: row.discountPct,
  discountAmt: row.discountAmt,
  taxPct: row.taxPct,
  taxAmt: row.taxAmt,
  qty: row.qty,
  total: row.total,
  net: row.net,
  lines: row.lines as BillingLineOutDto[],
  entry: row.entryBy,
  createdAt: row.createdAt.toISOString(),
});

export const toBillSettingDto = (row: BillSettingRow): BillSettingDto => ({
  id: row.id,
  date: row.date,
  month: row.month,
  customer: row.customer,
  total: row.total,
  discountPct: row.discountPct,
  discountAmt: row.discountAmt,
  taxPct: row.taxPct,
  taxAmt: row.taxAmt,
  net: row.net,
  createdAt: row.createdAt.toISOString(),
});
