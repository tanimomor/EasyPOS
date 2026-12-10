import { z } from 'zod';
import { idSchema } from '../common/ids';
import { paginationQuerySchema } from '../common/pagination.dto';
import { priceSchema } from '../products/product.dto';
import { dateSchema } from '../clients/client.dto';
import { BANK_PAY_MODES } from '../banks/bank.dto';

export const ASSET_STATUSES = ['Active', 'Sold', 'Scrapped', 'Written Off'] as const;
export type AssetStatus = (typeof ASSET_STATUSES)[number];
export const ASSET_DISPOSAL_TYPES = ['Sold', 'Scrapped', 'Written Off'] as const;

const assetPlain = {
  name: z.string().trim().min(1, 'Asset Name is required').max(160),
  category: z.string().trim().max(60),
  qty: z.number().int().min(1),
  brand: z.string().trim().max(120),
  serial: z.string().trim().max(120),
  purchaseDate: dateSchema,
  responsible: z.string().trim().max(160),
  location: z.string().trim().max(160),
  payMode: z.enum(BANK_PAY_MODES),
  cost: priceSchema.refine((n) => n > 0, 'Cost must be more than zero'),
  /** A yearly percent; 0 means no depreciation. */
  depreciation: z.number().min(0).max(100),
  salvage: priceSchema,
  remarks: z.string().trim().max(300),
  /** A file name only: the design has no real upload for these yet. */
  photo: z.string().trim().max(200),
  document: z.string().trim().max(200),
};
export const createAssetSchema = z.object({
  ...assetPlain,
  category: assetPlain.category.default(''),
  qty: assetPlain.qty.default(1),
  brand: assetPlain.brand.default(''),
  serial: assetPlain.serial.default(''),
  responsible: assetPlain.responsible.default(''),
  location: assetPlain.location.default(''),
  payMode: assetPlain.payMode.default('Cash'),
  depreciation: assetPlain.depreciation.default(0),
  salvage: assetPlain.salvage.default(0),
  remarks: assetPlain.remarks.default(''),
  photo: assetPlain.photo.default(''),
  document: assetPlain.document.default(''),
});
export type CreateAssetDto = z.infer<typeof createAssetSchema>;
export const updateAssetSchema = z.object(assetPlain).partial();
export type UpdateAssetDto = z.infer<typeof updateAssetSchema>;

export interface AssetDto extends CreateAssetDto {
  id: string;
  /** "AST-0001" */
  code: string;
  /** "ASP-202612.1.1" */
  invoice: string;
  status: AssetStatus;
  /** The cost less its depreciation up to today, never below the salvage value. Worked out, never typed. */
  bookValue: number;
  entry: string;
  createdAt: string;
}

export const assetListQuerySchema = paginationQuerySchema.extend({
  search: z.string().trim().max(100).optional(),
  status: z.enum(ASSET_STATUSES).optional(),
});
export type AssetListQuery = z.infer<typeof assetListQuerySchema>;
export const assetIdParams = z.object({ id: idSchema });

const maintenancePlain = {
  date: dateSchema,
  assetId: idSchema,
  vendor: z.string().trim().max(160).default(''),
  work: z.string().trim().min(1, 'Work / Description is required').max(300),
  payMode: z.enum(BANK_PAY_MODES).default('Cash'),
  amount: priceSchema.refine((n) => n > 0, 'Amount must be more than zero'),
  remarks: z.string().trim().max(300).default(''),
};
export const createAssetMaintenanceSchema = z.object(maintenancePlain);
export type CreateAssetMaintenanceDto = z.infer<typeof createAssetMaintenanceSchema>;

export interface AssetMaintenanceDto extends CreateAssetMaintenanceDto {
  id: string;
  /** "AM-202612.1.1" */
  invoice: string;
  assetCode: string;
  assetName: string;
  entry: string;
  createdAt: string;
}

export const assetMaintenanceListQuerySchema = paginationQuerySchema.extend({ search: z.string().trim().max(100).optional() });
export type AssetMaintenanceListQuery = z.infer<typeof assetMaintenanceListQuerySchema>;

const disposalPlain = {
  date: dateSchema,
  assetId: idSchema,
  type: z.enum(ASSET_DISPOSAL_TYPES).default('Sold'),
  buyer: z.string().trim().max(160).default(''),
  receiveMode: z.enum(BANK_PAY_MODES).default('Cash'),
  amount: priceSchema,
  remarks: z.string().trim().max(300).default(''),
};
export const createAssetDisposalSchema = z.object(disposalPlain).refine((d) => d.type !== 'Sold' || d.amount > 0, { path: ['amount'], message: 'Sale Amount must be more than zero' });
export type CreateAssetDisposalDto = z.infer<typeof createAssetDisposalSchema>;

export interface AssetDisposalDto extends CreateAssetDisposalDto {
  id: string;
  /** "AD-202612.1.1" */
  invoice: string;
  assetCode: string;
  assetName: string;
  /** The asset's book value on the disposal date. */
  bookValue: number;
  /** Sale amount less the book value. */
  gain: number;
  entry: string;
  createdAt: string;
}

export const assetDisposalListQuerySchema = paginationQuerySchema.extend({ search: z.string().trim().max(100).optional() });
export type AssetDisposalListQuery = z.infer<typeof assetDisposalListQuerySchema>;
