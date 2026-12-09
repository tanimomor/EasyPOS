import { z } from 'zod';
import { idSchema } from '../common/ids';
import { paginationQuerySchema } from '../common/pagination.dto';

/** The yes/no settings of an item. `active` starts on, the rest off. */
export const PRODUCT_FLAGS = ['active', 'expireDate', 'boxOrPack', 'warranty', 'nonCountStock', 'imei', 'yard', 'vehicle', 'color'] as const;
export type ProductFlag = (typeof PRODUCT_FLAGS)[number];

/** Money is whole poisha. */
export const priceSchema = z.number().int('Use a whole number of poisha').min(0).max(100_000_000_000);

export const productCodeSchema = z.string().trim().min(1, 'Item Code/Barcode is required').max(64);

const productFields = {
  name: z.string().trim().min(1, 'Item Name is required').max(160),
  description: z.string().trim().max(500).default(''),
  categoryId: idSchema,
  departmentId: idSchema,
  companyId: idSchema,
  unitId: idSchema,
  /** Optional: a sub category of the chosen category. */
  subcategoryId: idSchema.nullable().default(null),
  /** Optional: "Purchase From", who the item is bought from. */
  supplierId: idSchema.nullable().default(null),
  purchasePrice: priceSchema,
  salesPrice: priceSchema,
  wholesalePrice: priceSchema,
  active: z.boolean().default(true),
  expireDate: z.boolean().default(false),
  boxOrPack: z.boolean().default(false),
  warranty: z.boolean().default(false),
  nonCountStock: z.boolean().default(false),
  imei: z.boolean().default(false),
  yard: z.boolean().default(false),
  vehicle: z.boolean().default(false),
  color: z.boolean().default(false),
  /** An address returned by the picture upload; empty for no picture. */
  imageUrl: z.string().max(500).default(''),
};

export const createProductSchema = z.object({ code: productCodeSchema, ...productFields });
export type CreateProductDto = z.infer<typeof createProductSchema>;

/** An item's code is not changed here: Item Barcode Change keeps the history. */
export const updateProductSchema = z.object(productFields);
export type UpdateProductDto = z.infer<typeof updateProductSchema>;

export interface ProductDto {
  id: string;
  code: string;
  name: string;
  description: string;
  categoryId: string;
  departmentId: string;
  companyId: string;
  unitId: string;
  subcategoryId: string | null;
  supplierId: string | null;
  purchasePrice: number;
  salesPrice: number;
  wholesalePrice: number;
  active: boolean;
  expireDate: boolean;
  boxOrPack: boolean;
  warranty: boolean;
  nonCountStock: boolean;
  imei: boolean;
  yard: boolean;
  vehicle: boolean;
  color: boolean;
  imageUrl: string;
  /** Worked out from the stock movements; never typed in. */
  stock: number;
  /** Who entered it. */
  entry: string;
  createdAt: string;
}

export const productListQuerySchema = paginationQuerySchema.extend({
  /** Looks in name, code, category and company. */
  search: z.string().trim().max(100).optional(),
  /** "active,imei": only items with all of these on. */
  flags: z
    .string()
    .optional()
    .transform((v) => (v ? v.split(',').map((s) => s.trim()).filter(Boolean) : []))
    .pipe(z.array(z.enum(PRODUCT_FLAGS))),
  sort: z.enum(['newest', 'stock']).default('newest'),
});
export type ProductListQuery = z.infer<typeof productListQuerySchema>;

export const changeCodeSchema = z.object({ newCode: productCodeSchema });
export type ChangeCodeDto = z.infer<typeof changeCodeSchema>;

export interface BarcodeChangeDto {
  id: string;
  productId: string;
  itemName: string;
  firstCode: string;
  previousCode: string;
  newCode: string;
  entryBy: string;
  branch: string;
  createdAt: string;
}

export const searchPageQuerySchema = paginationQuerySchema.extend({ search: z.string().trim().max(100).optional() });
export type SearchPageQuery = z.infer<typeof searchPageQuerySchema>;

export interface ProductStatsDto {
  products: number;
  categories: number;
}
