import { boolean, index, pgTable, text } from 'drizzle-orm/pg-core';
import { idColumn, tenantIdColumn, timestamps } from '../../db/tenant-columns';
import { tenants } from '../tenants/tenant.schema';

/** A quick personal note. Pinned, archived and trashed are independent flags, not one status. */
export const notes = pgTable(
  'notes',
  {
    id: idColumn(),
    tenantId: tenantIdColumn().references(() => tenants.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    body: text('body').notNull().default(''),
    pinned: boolean('pinned').notNull().default(false),
    archived: boolean('archived').notNull().default(false),
    trashed: boolean('trashed').notNull().default(false),
    ...timestamps(),
  },
  (t) => [index('notes_tenant_created_idx').on(t.tenantId, t.createdAt)],
);
