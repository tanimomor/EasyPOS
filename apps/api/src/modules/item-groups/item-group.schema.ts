import { ITEM_GROUP_KINDS } from '@easypos/shared';
import { index, pgTable, text, uniqueIndex } from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';
import { idColumn, tenantIdColumn, timestamps } from '../../db/tenant-columns';
import { tenants } from '../tenants/tenant.schema';

/** Categories, departments, companies and units: the lists an item belongs to. */
export const itemGroups = pgTable(
  'item_groups',
  {
    id: idColumn(),
    tenantId: tenantIdColumn().references(() => tenants.id, { onDelete: 'cascade' }),
    kind: text('kind', { enum: ITEM_GROUP_KINDS }).notNull(),
    name: text('name').notNull(),
    ...timestamps(),
  },
  (t) => [
    // A name is used once in a list, whatever its letter case.
    uniqueIndex('item_groups_tenant_kind_name_uq').on(t.tenantId, t.kind, sql`lower(${t.name})`),
    index('item_groups_tenant_kind_created_idx').on(t.tenantId, t.kind, t.createdAt),
  ],
);
