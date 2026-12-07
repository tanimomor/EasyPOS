import { z } from 'zod';
import { idSchema } from '../common/ids';
import { documentFields, documentListFields, type DayTotalDto, type DocumentDto, type HourTotalDto } from '../trade/trade.dto';

export const PURCHASE_KINDS = ['purchase-order', 'purchase', 'purchase-return'] as const;
export type PurchaseKind = (typeof PURCHASE_KINDS)[number];

export const createPurchaseSchema = z.object({ kind: z.enum(PURCHASE_KINDS), clientId: idSchema.describe('The supplier'), ...documentFields });
export type CreatePurchaseDto = z.infer<typeof createPurchaseSchema>;

export type PurchaseDto = DocumentDto<PurchaseKind>;

export const purchaseListQuerySchema = documentListFields.extend({ kind: z.enum(PURCHASE_KINDS) });
export type PurchaseListQuery = z.infer<typeof purchaseListQuerySchema>;

export const purchaseKindQuerySchema = z.object({ kind: z.enum(PURCHASE_KINDS) });

export interface PurchaseSummaryDto {
  totals: { purchase: number; purchaseReturn: number };
  days: DayTotalDto<PurchaseKind>[];
  /** Today's purchases by hour. */
  hours: HourTotalDto[];
}
