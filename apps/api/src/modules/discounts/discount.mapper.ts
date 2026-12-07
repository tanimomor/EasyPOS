import type { DiscountDto } from '@easypos/shared';
import type { DiscountRow } from './discount.repository';

export const toDiscountDto = (row: DiscountRow): DiscountDto => ({
  id: row.id,
  refNo: row.refNo,
  fromDate: row.fromDate,
  toDate: row.toDate,
  type: row.type,
  productId: row.productId,
  percent: row.percentHundredths / 100,
  amount: row.amount,
  createdAt: row.createdAt.toISOString(),
});
