import { z } from 'zod';
import { idSchema } from '../common/ids';
import { paginationQuerySchema } from '../common/pagination.dto';
import { priceSchema } from '../products/product.dto';
import { dateSchema } from '../clients/client.dto';

/** Money paid to a client (usually a supplier) or received from one (usually a customer). */
export const CLIENT_MONEY_DIRECTIONS = ['payment', 'receive'] as const;
export type ClientMoneyDirection = (typeof CLIENT_MONEY_DIRECTIONS)[number];

export const MONEY_PAY_MODES = ['Cash', 'Bank', 'bKash', 'Nagad', 'Rocket'] as const;

export const createClientMoneySchema = z.object({
  date: dateSchema,
  clientId: idSchema,
  payMode: z.enum(MONEY_PAY_MODES).default('Cash'),
  /** What was paid or received, in poisha. */
  amount: priceSchema.refine((n) => n > 0, 'Amount must be more than zero'),
  /** A reduction given on top of it: the debt falls by the amount and the discount together. */
  discount: priceSchema.default(0),
  remarks: z.string().trim().max(300).default(''),
  sms: z.boolean().default(false),
});
export type CreateClientMoneyDto = z.infer<typeof createClientMoneySchema>;

export interface ClientMoneyDto {
  id: string;
  /** "CP-202612.1.1" for a payment, "CR-202612.1.1" for a receive. */
  invoiceNo: string;
  date: string;
  clientId: string;
  clientCode: string;
  clientName: string;
  mobile: string;
  payMode: string;
  amount: number;
  discount: number;
  remarks: string;
  sms: boolean;
  entry: string;
  createdAt: string;
}

export const clientMoneyListQuerySchema = paginationQuerySchema.extend({
  /** Looks in the client's name, mobile and the invoice number. */
  search: z.string().trim().max(100).optional(),
  from: dateSchema.optional(),
  to: dateSchema.optional(),
});
export type ClientMoneyListQuery = z.infer<typeof clientMoneyListQuerySchema>;
