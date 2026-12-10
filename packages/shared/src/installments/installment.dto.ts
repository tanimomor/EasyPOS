import { z } from 'zod';
import { idSchema } from '../common/ids';
import { paginationQuerySchema } from '../common/pagination.dto';
import { priceSchema } from '../products/product.dto';
import { dateSchema } from '../clients/client.dto';

export const INSTALLMENT_TYPES = ['Weekly', 'Monthly', 'Quarterly', 'Yearly'] as const;

const plain = {
  invoice: z.string().trim().min(1, 'Search Sales Invoice is required').max(60),
  clientName: z.string().trim().max(160),
  mobile: z.string().trim().max(15),
  total: priceSchema,
  down: priceSchema,
  type: z.enum(INSTALLMENT_TYPES),
  date: dateSchema,
  amount: priceSchema.refine((n) => n > 0, 'Installment Amount must be more than zero'),
  count: z.number().int().min(1, 'Total Installment Count must be more than zero'),
  paid: z.number().int().min(0),
  reminder: z.boolean(),
  complete: z.boolean(),
  endedBy: z.string().trim().max(160),
  endedDate: dateSchema.or(z.literal('')),
};
export const createInstallmentSchema = z.object({
  ...plain,
  clientName: plain.clientName.default(''),
  mobile: plain.mobile.default(''),
  total: plain.total.default(0),
  down: plain.down.default(0),
  paid: plain.paid.default(0),
  reminder: plain.reminder.default(false),
  complete: plain.complete.default(false),
  endedBy: plain.endedBy.default(''),
  endedDate: plain.endedDate.default(''),
});
export type CreateInstallmentDto = z.infer<typeof createInstallmentSchema>;
export const updateInstallmentSchema = z.object(plain).partial();
export type UpdateInstallmentDto = z.infer<typeof updateInstallmentSchema>;

export interface InstallmentDto extends CreateInstallmentDto {
  id: string;
  /** "INST-202612.1.1" */
  installmentId: string;
  /** total less down, never below zero. Worked out, never typed. */
  remaining: number;
  createdAt: string;
}
export const installmentListQuerySchema = paginationQuerySchema.extend({ search: z.string().trim().max(100).optional(), from: dateSchema.optional(), to: dateSchema.optional() });
export type InstallmentListQuery = z.infer<typeof installmentListQuerySchema>;
export const installmentIdParams = z.object({ id: idSchema });
