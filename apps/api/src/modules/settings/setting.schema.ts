import { LIST_KINDS } from '@easypos/shared';
import { sql } from 'drizzle-orm';
import { index, jsonb, pgTable, text, uniqueIndex } from 'drizzle-orm/pg-core';
import { idColumn, tenantIdColumn, timestamps } from '../../db/tenant-columns';
import { tenants } from '../tenants/tenant.schema';

/** A shop's saved settings, one row per name (the label design, for now). */
export const settings = pgTable(
  'settings',
  {
    id: idColumn(),
    tenantId: tenantIdColumn().references(() => tenants.id, { onDelete: 'cascade' }),
    key: text('key').notNull(),
    value: jsonb('value').notNull(),
    ...timestamps(),
  },
  (t) => [uniqueIndex('settings_tenant_key_uq').on(t.tenantId, t.key), index('settings_tenant_created_idx').on(t.tenantId, t.createdAt)],
);

/** The names a shop added to a drop-down list. */
export const listOptions = pgTable(
  'list_options',
  {
    id: idColumn(),
    tenantId: tenantIdColumn().references(() => tenants.id, { onDelete: 'cascade' }),
    kind: text('kind', { enum: LIST_KINDS }).notNull(),
    parent: text('parent').notNull().default(''),
    name: text('name').notNull(),
    ...timestamps(),
  },
  (t) => [uniqueIndex('list_options_tenant_name_uq').on(t.tenantId, t.kind, t.parent, sql`lower(${t.name})`), index('list_options_tenant_created_idx').on(t.tenantId, t.createdAt)],
);
