import { z } from 'zod';
import { idSchema } from '../common/ids';
import { paginationQuerySchema } from '../common/pagination.dto';
import { dateSchema } from '../clients/client.dto';

export const createStockAuditSchema = z.object({
  date: dateSchema,
  productId: idSchema,
  /** What was counted by hand. The system stock is read on the server, never sent by the screen. */
  physical: z.number().int('Physical Stock must be a whole number').min(0, 'Physical Stock is required'),
});
export type CreateStockAuditDto = z.infer<typeof createStockAuditSchema>;

export const updateStockAuditSchema = z.object({ physical: createStockAuditSchema.shape.physical });
export type UpdateStockAuditDto = z.infer<typeof updateStockAuditSchema>;

export interface StockAuditDto {
  id: string;
  date: string;
  productId: string;
  itemCode: string;
  itemName: string;
  /** The system stock at the moment it was counted. */
  stock: number;
  physical: number;
  difference: number;
  entry: string;
  createdAt: string;
}

export const stockAuditListQuerySchema = paginationQuerySchema.extend({
  date: dateSchema.optional(),
});
export type StockAuditListQuery = z.infer<typeof stockAuditListQuerySchema>;

export const stockAuditIdParams = z.object({ id: idSchema });
