import { z } from 'zod';

/** The four lists an item belongs to. They share one table and one screen. */
/** `subcategory` belongs to one category. `supplier` is "Purchase From": who an item is bought from. */
export const ITEM_GROUP_KINDS = ['category', 'subcategory', 'department', 'company', 'unit', 'supplier'] as const;
export type ItemGroupKind = (typeof ITEM_GROUP_KINDS)[number];

export const itemGroupNameSchema = z.string().trim().min(1, 'Name is required').max(80);

export const createItemGroupSchema = z
  .object({ kind: z.enum(ITEM_GROUP_KINDS), name: itemGroupNameSchema, /** The category of a sub category. */ parentId: z.uuid().nullish() })
  .refine((g) => (g.kind === 'subcategory') === !!g.parentId, { path: ['parentId'], message: 'A sub category needs its category, and nothing else has one' });
export type CreateItemGroupDto = z.infer<typeof createItemGroupSchema>;

export const renameItemGroupSchema = z.object({ name: itemGroupNameSchema });
export type RenameItemGroupDto = z.infer<typeof renameItemGroupSchema>;

export const itemGroupListQuerySchema = z.object({ kind: z.enum(ITEM_GROUP_KINDS).optional() });

export interface ItemGroupDto {
  id: string;
  kind: ItemGroupKind;
  name: string;
  /** For a sub category: the category it is in. */
  parentId: string | null;
  createdAt: string;
}
