import { z } from 'zod';

/** The four lists an item belongs to. They share one table and one screen. */
export const ITEM_GROUP_KINDS = ['category', 'department', 'company', 'unit'] as const;
export type ItemGroupKind = (typeof ITEM_GROUP_KINDS)[number];

export const itemGroupNameSchema = z.string().trim().min(1, 'Name is required').max(80);

export const createItemGroupSchema = z.object({ kind: z.enum(ITEM_GROUP_KINDS), name: itemGroupNameSchema });
export type CreateItemGroupDto = z.infer<typeof createItemGroupSchema>;

export const renameItemGroupSchema = z.object({ name: itemGroupNameSchema });
export type RenameItemGroupDto = z.infer<typeof renameItemGroupSchema>;

export const itemGroupListQuerySchema = z.object({ kind: z.enum(ITEM_GROUP_KINDS).optional() });

export interface ItemGroupDto {
  id: string;
  kind: ItemGroupKind;
  name: string;
  createdAt: string;
}
