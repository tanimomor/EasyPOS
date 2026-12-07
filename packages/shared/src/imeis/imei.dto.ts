import { z } from 'zod';

export const imeiSerialSchema = z.string().trim().min(1, 'New IMEI is required').max(64);

export const changeImeiSchema = z.object({ serial: imeiSerialSchema });
export type ChangeImeiDto = z.infer<typeof changeImeiSchema>;

export interface ImeiDto {
  id: string;
  serial: string;
  productId: string;
  /** The item's current code. */
  itemCode: string;
  isUsed: boolean;
  purchaseInvoice: string;
  purchaseReturn: string;
  salesInvoice: string;
  salesReturn: string;
  damageInvoice: string;
}
