import { index, pgTable, text, uniqueIndex } from 'drizzle-orm/pg-core';
import { TENANT_STATUSES } from '@easypos/shared';
import { idColumn, timestamps } from '../../db/tenant-columns';

/** A shop. The one table without a `tenant_id`: it is the tenant. */
export const tenants = pgTable(
  'tenants',
  {
    id: idColumn(),
    code: text('code').notNull(),
    name: text('name').notNull(),
    status: text('status', { enum: TENANT_STATUSES }).notNull().default('active'),
    ...timestamps(),
  },
  (t) => [uniqueIndex('tenants_code_uq').on(t.code), index('tenants_created_idx').on(t.createdAt)],
);
