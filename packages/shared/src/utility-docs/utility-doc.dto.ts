import { z } from 'zod';
import { idSchema } from '../common/ids';
import { paginationQuerySchema } from '../common/pagination.dto';
import { priceSchema } from '../products/product.dto';
import { dateSchema } from '../clients/client.dto';

/** A transfer (branch to branch), a quotation, a chalan (a delivery note) or a damage report: a paper document of lines, kept for the record. */
export const UTILITY_DOC_KINDS = ['transfer', 'quotation', 'chalan', 'damage'] as const;
export type UtilityDocKind = (typeof UTILITY_DOC_KINDS)[number];

export const utilityDocLineSchema = z.object({
  itemId: idSchema,
  qty: z.number().int().min(1).default(1),
  damageQty: z.number().int().min(0).default(0),
  price: priceSchema.default(0),
  note: z.string().trim().max(200).default(''),
});
export type UtilityDocLineDto = z.infer<typeof utilityDocLineSchema>;

export interface UtilityDocLineOutDto extends UtilityDocLineDto {
  itemCode: string;
  name: string;
  unit: string;
  amount: number;
}

export const createUtilityDocSchema = z.object({
  date: dateSchema,
  fromBranch: z.string().trim().max(80).default(''),
  toBranch: z.string().trim().max(80).default(''),
  clientCode: z.string().trim().max(40).default(''),
  clientName: z.string().trim().max(160).default('Cash'),
  mobile: z.string().trim().max(15).default(''),
  address: z.string().trim().max(300).default(''),
  damageType: z.string().trim().max(40).default(''),
  remarks: z.string().trim().max(300).default(''),
  transport: priceSchema.default(0),
  others: priceSchema.default(0),
  discountPct: z.number().min(0).max(100).nullable().default(null),
  discountAmt: priceSchema.default(0),
  cash: priceSchema.default(0),
  cashAuto: z.boolean().default(false),
  lines: z.array(utilityDocLineSchema).min(1, 'Add at least one item'),
});
export type CreateUtilityDocDto = z.infer<typeof createUtilityDocSchema>;

export interface UtilityDocDto extends CreateUtilityDocDto {
  id: string;
  kind: UtilityDocKind;
  invoice: string;
  lines: UtilityDocLineOutDto[];
  itemCount: number;
  totalQty: number;
  total: number;
  net: number;
  due: number;
  entry: string;
  createdAt: string;
}

export const utilityDocListQuerySchema = paginationQuerySchema.extend({
  search: z.string().trim().max(100).optional(),
  from: dateSchema.optional(),
  to: dateSchema.optional(),
});
export type UtilityDocListQuery = z.infer<typeof utilityDocListQuerySchema>;
export const utilityDocIdParams = z.object({ id: idSchema });
