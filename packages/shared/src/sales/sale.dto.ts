import { z } from 'zod';
import { idSchema } from '../common/ids';
import { documentFields, documentListFields, type DayTotalDto, type DocumentDto, type HourTotalDto } from '../trade/trade.dto';

export const SALE_KINDS = ['sales-order', 'sale', 'sales-return'] as const;
export type SaleKind = (typeof SALE_KINDS)[number];

export const PAY_MODES = ['Cash', 'Card', 'Mobile Banking'] as const;

export const createSaleSchema = z.object({
  kind: z.enum(SALE_KINDS),
  /** Null: a customer who just walks in. */
  clientId: idSchema.nullable().default(null),
  ...documentFields,
  employee: z.string().trim().max(80).default(''),
  payMode: z.enum(PAY_MODES).default('Cash'),
  /** Park a sale instead of completing it: it moves no stock and no money. */
  hold: z.boolean().default(false),
});
export type CreateSaleDto = z.infer<typeof createSaleSchema>;

export type SaleDto = DocumentDto<SaleKind>;

export const saleListQuerySchema = documentListFields.extend({ kind: z.enum(SALE_KINDS), delivered: z.enum(['true', 'false']).optional() });
export type SaleListQuery = z.infer<typeof saleListQuerySchema>;

export const saleKindQuerySchema = z.object({ kind: z.enum(SALE_KINDS) });

export interface SoldProductDto {
  productId: string;
  name: string;
  price: number;
  qty: number;
  amount: number;
}
export interface SoldLineDto {
  key: string;
  name: string;
  qty: number;
  price: number;
  amount: number;
}
export interface TopCustomerDto {
  name: string;
  place: string;
  invoices: number;
  amount: number;
}
export interface CategoryCountDto {
  name: string;
  count: number;
}

export interface SalesSummaryDto {
  totals: { sale: number; salesReturn: number };
  days: DayTotalDto<SaleKind>[];
  /** Today's sales by hour. */
  hours: HourTotalDto[];
  pendingDeliveries: number;
  topProducts: SoldProductDto[];
  recent: { latest: SoldLineDto[]; highest: SoldLineDto[] };
  topCustomers: { month: TopCustomerDto[]; year: TopCustomerDto[]; all: TopCustomerDto[] };
  categories: { today: CategoryCountDto[]; week: CategoryCountDto[] };
}
