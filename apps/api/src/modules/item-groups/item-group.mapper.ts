import type { ItemGroupDto } from '@easypos/shared';
import type { ItemGroupRow } from './item-group.repository';

export const toItemGroupDto = (row: ItemGroupRow): ItemGroupDto => ({
  id: row.id,
  kind: row.kind,
  name: row.name,
  parentId: row.parentId,
  createdAt: row.createdAt.toISOString(),
});
