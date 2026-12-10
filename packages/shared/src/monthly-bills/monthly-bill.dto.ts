import { z } from 'zod';
import { idSchema } from '../common/ids';
import { paginationQuerySchema } from '../common/pagination.dto';
import { priceSchema } from '../products/product.dto';
import { dateSchema } from '../clients/client.dto';

const itemPlain = {
  name: z.string().trim().min(1, 'Item Name is required').max(160),
  price: priceSchema,
  description: z.string().trim().max(300),
  active: z.boolean(),
};
export const createBillItemSchema = z.object({ ...itemPlain, price: itemPlain.price.default(0), description: itemPlain.description.default(''), active: itemPlain.active.default(true) });
export type CreateBillItemDto = z.infer<typeof createBillItemSchema>;
export const updateBillItemSchema = z.object(itemPlain).partial();
export type UpdateBillItemDto = z.infer<typeof updateBillItemSchema>;
export interface BillItemDto extends CreateBillItemDto {
  id: string;
  /** "GBI00001" */
  code: string;
  entry: string;
  createdAt: string;
}
export const billItemListQuerySchema = paginationQuerySchema.extend({ search: z.string().trim().max(100).optional() });
export type BillItemListQuery = z.infer<typeof billItemListQuerySchema>;
export const billItemIdParams = z.object({ id: idSchema });

export const billingLineSchema = z.object({ billItemId: idSchema, qty: z.number().int().min(1).default(1), price: priceSchema });
export type BillingLineDto = z.infer<typeof billingLineSchema>;
export interface BillingLineOutDto extends BillingLineDto {
  code: string;
  name: string;
  amount: number;
}

export const createBillingSchema = z.object({
  date: dateSchema,
  clientName: z.string().trim().min(1, 'Customer is required').max(160),
  mobile: z.string().trim().max(15).default(''),
  address: z.string().trim().max(300).default(''),
  employee: z.string().trim().max(160).default(''),
  remarks: z.string().trim().max(300).default(''),
  recurring: z.boolean().default(false),
  discountPct: z.number().min(0).max(100).nullable().default(null),
  discountAmt: priceSchema.default(0),
  taxPct: z.number().min(0).max(100).nullable().default(null),
  taxAmt: priceSchema.default(0),
  lines: z.array(billingLineSchema).min(1, 'Add at least one item'),
});
export type CreateBillingDto = z.infer<typeof createBillingSchema>;
export interface BillingDto extends CreateBillingDto {
  id: string;
  /** "GB-202612.1" */
  billNo: string;
  lines: BillingLineOutDto[];
  qty: number;
  total: number;
  /** total less the discount, plus the tax. Worked out, never typed. */
  net: number;
  entry: string;
  createdAt: string;
}
export const billingListQuerySchema = paginationQuerySchema.extend({ search: z.string().trim().max(100).optional(), from: dateSchema.optional(), to: dateSchema.optional() });
export type BillingListQuery = z.infer<typeof billingListQuerySchema>;

export const createBillSettingSchema = z.object({
  date: dateSchema,
  month: z.string().trim().min(1, 'Month is required').max(20),
  customer: z.string().trim().min(1, 'Customer is required').max(160),
  total: priceSchema,
  discountPct: z.number().min(0).max(100).nullable().default(null),
  discountAmt: priceSchema.default(0),
  taxPct: z.number().min(0).max(100).nullable().default(null),
  taxAmt: priceSchema.default(0),
});
export type CreateBillSettingDto = z.infer<typeof createBillSettingSchema>;
export interface BillSettingDto extends CreateBillSettingDto {
  id: string;
  net: number;
  createdAt: string;
}
export const billSettingListQuerySchema = paginationQuerySchema.extend({});
export type BillSettingListQuery = z.infer<typeof billSettingListQuerySchema>;
