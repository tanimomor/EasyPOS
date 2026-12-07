import { z } from 'zod';
import { idSchema } from '../common/ids';

/** Only the item-wise offer has a design so far. */
export const createDiscountSchema = z
  .object({
    fromDate: z.iso.date(),
    toDate: z.iso.date(),
    type: z.literal('item'),
    productId: idSchema,
    /** Two decimals at most, 0.01 to 100. */
    percent: z.number().min(0.01, 'Enter a discount').max(100).multipleOf(0.01),
  })
  .refine((d) => d.fromDate <= d.toDate, { path: ['toDate'], message: 'To Date must not be before From Date' });
export type CreateDiscountDto = z.infer<typeof createDiscountSchema>;

export interface DiscountDto {
  id: string;
  refNo: string;
  fromDate: string;
  toDate: string;
  type: 'item';
  productId: string;
  percent: number;
  /** Worked out by the server from the retail price at the time. Poisha. */
  amount: number;
  createdAt: string;
}
