import { z } from 'zod';
import { idSchema } from '../common/ids';
import { paginationQuerySchema } from '../common/pagination.dto';
import { priceSchema } from '../products/product.dto';
import { dateSchema } from '../clients/client.dto';

export const STOCK_REASONS = ['transfer-out', 'transfer-in', 'purchase', 'purchase-return', 'sale', 'sales-return'] as const;
export type StockReason = (typeof STOCK_REASONS)[number];

/** Stock is the sum of these lines; a line is added, never changed. */
const qtySchema = z.number().int('Use a whole number').min(1).max(1_000_000_000);

export const createTransferSchema = z.object({
  remarks: z.string().trim().max(200).default(''),
  fromProductId: idSchema,
  toProductId: idSchema,
  outQty: qtySchema,
  outPrice: priceSchema,
  inQty: qtySchema,
  inPrice: priceSchema,
});
export type CreateTransferDto = z.infer<typeof createTransferSchema>;

export interface TransferDto {
  id: string;
  invoiceNo: string;
  date: string;
  remarks: string;
  fromProductId: string;
  toProductId: string;
  outQty: number;
  outPrice: number;
  inQty: number;
  inPrice: number;
  createdAt: string;
}

export interface NextInvoiceDto {
  invoiceNo: string;
}

export const transferListQuerySchema = paginationQuerySchema.extend({ from: dateSchema.optional(), to: dateSchema.optional() });
export type TransferListQuery = z.infer<typeof transferListQuerySchema>;

/** A transfer with what its two items are called now. */
export interface TransferListItemDto extends TransferDto {
  fromCode: string;
  fromName: string;
  toCode: string;
  toName: string;
  entry: string;
}
