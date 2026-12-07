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
