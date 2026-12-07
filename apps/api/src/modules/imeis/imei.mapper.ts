import type { ImeiDto } from '@easypos/shared';
import type { ImeiRow } from './imei.repository';

export const toImeiDto = (row: ImeiRow, itemCode: string): ImeiDto => ({
  id: row.id,
  serial: row.serial,
  productId: row.productId,
  itemCode,
  isUsed: row.isUsed,
  purchaseInvoice: row.purchaseInvoice,
  purchaseReturn: row.purchaseReturn,
  salesInvoice: row.salesInvoice,
  salesReturn: row.salesReturn,
  damageInvoice: row.damageInvoice,
});
