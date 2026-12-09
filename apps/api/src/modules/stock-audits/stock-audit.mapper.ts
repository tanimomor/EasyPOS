import type { StockAuditDto } from '@easypos/shared';
import type { StockAuditRow } from './stock-audit.repository';

export const toStockAuditDto = (row: StockAuditRow, itemCode: string, itemName: string): StockAuditDto => ({
  id: row.id,
  date: row.date,
  productId: row.productId,
  itemCode,
  itemName,
  stock: row.stock,
  physical: row.physical,
  difference: row.physical - row.stock,
  entry: row.entryBy,
  createdAt: row.createdAt.toISOString(),
});
