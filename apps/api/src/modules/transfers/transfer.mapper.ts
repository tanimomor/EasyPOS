import type { TransferDto } from '@easypos/shared';
import type { TransferRow } from './transfer.repository';

export const toTransferDto = (row: TransferRow): TransferDto => ({
  id: row.id,
  invoiceNo: row.invoiceNo,
  date: row.date,
  remarks: row.remarks,
  fromProductId: row.fromProductId,
  toProductId: row.toProductId,
  outQty: row.outQty,
  outPrice: row.outPrice,
  inQty: row.inQty,
  inPrice: row.inPrice,
  createdAt: row.createdAt.toISOString(),
});
