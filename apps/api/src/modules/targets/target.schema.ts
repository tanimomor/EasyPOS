import { TARGET_PERIODS, TARGET_TYPES } from '@easypos/shared';
import { bigint, index, pgTable, text } from 'drizzle-orm/pg-core';
import { idColumn, tenantIdColumn, timestamps } from '../../db/tenant-columns';
import { tenants } from '../tenants/tenant.schema';

export const targets = pgTable(
  'targets',
  {
    id: idColumn(),
    tenantId: tenantIdColumn().references(() => tenants.id, { onDelete: 'cascade' }),
    type: text('type', { enum: TARGET_TYPES }).notNull().default('Employee'),
    reference: text('reference').notNull(),
    refCode: text('ref_code').notNull().default(''),
    period: text('period', { enum: TARGET_PERIODS }).notNull().default('Monthly'),
    start: text('start').notNull(),
    end: text('end').notNull(),
    target: bigint('target', { mode: 'number' }).notNull(),
    achieved: bigint('achieved', { mode: 'number' }).notNull().default(0),
    ...timestamps(),
  },
  (t) => [index('targets_tenant_created_idx').on(t.tenantId, t.createdAt)],
);
