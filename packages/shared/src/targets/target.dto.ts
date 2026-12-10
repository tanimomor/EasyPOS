import { z } from 'zod';
import { idSchema } from '../common/ids';
import { paginationQuerySchema } from '../common/pagination.dto';
import { priceSchema } from '../products/product.dto';
import { dateSchema } from '../clients/client.dto';

export const TARGET_TYPES = ['Employee', 'Item', 'Company', 'Category', 'Branch'] as const;
export const TARGET_PERIODS = ['Daily', 'Weekly', 'Monthly', 'Yearly'] as const;

const targetPlain = {
  type: z.enum(TARGET_TYPES).default('Employee'),
  reference: z.string().trim().min(1, 'Reference is required').max(160),
  refCode: z.string().trim().max(40).default(''),
  period: z.enum(TARGET_PERIODS).default('Monthly'),
  start: dateSchema,
  end: dateSchema,
  target: priceSchema.refine((n) => n > 0, 'Target must be more than zero'),
  achieved: priceSchema.default(0),
};
export const createTargetSchema = z.object(targetPlain).refine((d) => d.end >= d.start, { path: ['end'], message: 'End date must be after the start date' });
export type CreateTargetDto = z.infer<typeof createTargetSchema>;
export const updateTargetSchema = z.object(targetPlain).partial();
export type UpdateTargetDto = z.infer<typeof updateTargetSchema>;

export interface TargetDto extends CreateTargetDto {
  id: string;
  createdAt: string;
}
export const targetListQuerySchema = paginationQuerySchema.extend({
  search: z.string().trim().max(100).optional(),
  type: z.enum(TARGET_TYPES).optional(),
  period: z.enum(TARGET_PERIODS).optional(),
});
export type TargetListQuery = z.infer<typeof targetListQuerySchema>;
export const targetIdParams = z.object({ id: idSchema });
