import type { ClientMoneyDto } from '@easypos/shared';
import type { ClientMoneyRow } from './client-money.repository';

export const toClientMoneyDto = (row: ClientMoneyRow): ClientMoneyDto => ({
  id: row.id,
  invoiceNo: row.invoiceNo,
  date: row.date,
  clientId: row.clientId,
  clientCode: row.clientCode,
  clientName: row.clientName,
  mobile: row.mobile,
  payMode: row.payMode,
  amount: row.amount,
  discount: row.discount,
  remarks: row.remarks,
  sms: row.sms,
  entry: row.entryBy,
  createdAt: row.createdAt.toISOString(),
});
