import { INSTALLMENT_TYPES } from '@easypos/shared';
import { bigint, boolean, index, integer, pgTable, text, uniqueIndex } from 'drizzle-orm/pg-core';
import { idColumn, tenantIdColumn, timestamps } from '../../db/tenant-columns';
import { tenants } from '../tenants/tenant.schema';

export const installments = pgTable(
  'installments',
  {
    id: idColumn(),
    tenantId: tenantIdColumn().references(() => tenants.id, { onDelete: 'cascade' }),
    seq: integer('seq').notNull(),
    installmentId: text('installment_id').notNull(),
    invoice: text('invoice').notNull(),
    clientName: text('client_name').notNull().default(''),
    mobile: text('mobile').notNull().default(''),
    total: bigint('total', { mode: 'number' }).notNull().default(0),
    down: bigint('down', { mode: 'number' }).notNull().default(0),
    type: text('type', { enum: INSTALLMENT_TYPES }).notNull(),
    date: text('date').notNull(),
    amount: bigint('amount', { mode: 'number' }).notNull(),
    count: integer('count').notNull(),
    paid: integer('paid').notNull().default(0),
    reminder: boolean('reminder').notNull().default(false),
    complete: boolean('complete').notNull().default(false),
    endedBy: text('ended_by').notNull().default(''),
    endedDate: text('ended_date').notNull().default(''),
    ...timestamps(),
  },
  (t) => [uniqueIndex('installments_tenant_seq_uq').on(t.tenantId, t.seq), index('installments_tenant_date_idx').on(t.tenantId, t.date)],
);
