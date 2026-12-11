import { REMINDER_TYPES } from '@easypos/shared';
import { bigint, boolean, index, integer, pgTable, text, uniqueIndex } from 'drizzle-orm/pg-core';
import { idColumn, tenantIdColumn, timestamps } from '../../db/tenant-columns';
import { tenants } from '../tenants/tenant.schema';

export const reminders = pgTable(
  'reminders',
  {
    id: idColumn(),
    tenantId: tenantIdColumn().references(() => tenants.id, { onDelete: 'cascade' }),
    seq: integer('seq').notNull(),
    invoiceNo: text('invoice_no').notNull(),
    date: text('date').notNull(),
    reminderType: text('reminder_type', { enum: REMINDER_TYPES }).notNull().default('Once'),
    type: text('type').notNull().default(''),
    name: text('name').notNull().default(''),
    mobile: text('mobile').notNull().default(''),
    address: text('address').notNull().default(''),
    amount: bigint('amount', { mode: 'number' }).notNull().default(0),
    remarks: text('remarks').notNull(),
    finished: boolean('finished').notNull().default(false),
    entryBy: text('entry_by').notNull(),
    ...timestamps(),
  },
  (t) => [uniqueIndex('reminders_tenant_seq_uq').on(t.tenantId, t.seq), index('reminders_tenant_date_idx').on(t.tenantId, t.date)],
);
