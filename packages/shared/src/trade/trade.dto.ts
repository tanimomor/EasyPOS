import { z } from 'zod';
import { idSchema } from '../common/ids';
import { paginationQuerySchema } from '../common/pagination.dto';
import { dateSchema } from '../clients/client.dto';
import { priceSchema } from '../products/product.dto';

/** What purchases and sales documents have in common. */

const quantity = z.number().int('Qty must be a whole number').min(-1_000_000).max(1_000_000);

export const documentLineSchema = z
  .object({
    productId: idSchema,
    /** Negative only on a sale: a piece taken back at the counter. */
    qty: quantity,
    /** Returns only: pieces that came back damaged. */
    damageQty: quantity.min(0).default(0),
    price: priceSchema,
    /** Taken off each piece. */
    discount: priceSchema.default(0),
    /** Purchase: the price on the supplier's bill. */
    billingPrice: priceSchema.default(0),
    /** Purchase: what the item is sold at from now on. 0 leaves it as it is. */
    retailPrice: priceSchema.default(0),
    wholesalePrice: priceSchema.default(0),
    note: z.string().trim().max(200).default(''),
  })
  .refine((l) => l.discount <= l.price, { path: ['discount'], message: 'The discount is more than the price' });
export type DocumentLineInput = z.infer<typeof documentLineSchema>;

export const documentFields = {
  lines: z.array(documentLineSchema).min(1, 'Add at least one item to the list first').max(200),
  remarks: z.string().trim().max(500).default(''),
  transport: priceSchema.default(0),
  others: priceSchema.default(0),
  /** The special discount, as an amount. */
  discount: priceSchema.default(0),
  cash: priceSchema.default(0),
  /** The order this is made from. */
  orderId: idSchema.nullable().default(null),
  /** The invoice a return is made against. */
  refId: idSchema.nullable().default(null),
};

export interface DocumentLineDto {
  productId: string;
  code: string;
  name: string;
  unit: string;
  category: string;
  qty: number;
  damageQty: number;
  price: number;
  discount: number;
  billingPrice: number;
  retailPrice: number;
  wholesalePrice: number;
  note: string;
}

export interface DocumentDto<K extends string = string> {
  id: string;
  kind: K;
  invoiceNo: string;
  /** "YYYY-MM-DD" */
  date: string;
  /** "HH:MM" */
  time: string;
  /** Null for a customer who just walks in. */
  clientId: string | null;
  clientCode: string;
  clientName: string;
  address: string;
  mobile: string;
  lines: DocumentLineDto[];
  remarks: string;
  transport: number;
  others: number;
  discount: number;
  cash: number;
  total: number;
  billingTotal: number;
  net: number;
  due: number;
  /** Pending, Received, Billed, Complete, Returned or Hold. */
  status: string;
  orderId: string | null;
  /** How many pieces the order asked for. */
  orderQty: number;
  refId: string | null;
  employee: string;
  payMode: string;
  delivered: boolean;
  entry: string;
}

export const documentListFields = paginationQuerySchema.extend({
  /** Looks in invoice number, client name, mobile and address. */
  search: z.string().trim().max(100).optional(),
  from: dateSchema.optional(),
  to: dateSchema.optional(),
  status: z.string().trim().max(20).optional(),
});

/** One day's documents of one kind, added up. */
export interface DayTotalDto<K extends string = string> {
  date: string;
  kind: K;
  count: number;
  net: number;
}

export interface HourTotalDto {
  hour: number;
  net: number;
}
