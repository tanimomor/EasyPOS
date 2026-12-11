import { TICKET_CATEGORIES, TICKET_STATUSES } from '@easypos/shared';
import { boolean, index, integer, jsonb, pgTable, text, uniqueIndex } from 'drizzle-orm/pg-core';
import { idColumn, tenantIdColumn, timestamps } from '../../db/tenant-columns';
import { tenants } from '../tenants/tenant.schema';

export const tickets = pgTable(
  'tickets',
  {
    id: idColumn(),
    tenantId: tenantIdColumn().references(() => tenants.id, { onDelete: 'cascade' }),
    seq: integer('seq').notNull(),
    ticketId: text('ticket_id').notNull(),
    category: text('category', { enum: TICKET_CATEGORIES }).notNull().default('Other'),
    subject: text('subject').notNull(),
    description: text('description').notNull(),
    attachments: jsonb('attachments').notNull(),
    status: text('status', { enum: TICKET_STATUSES }).notNull().default('Open'),
    replied: boolean('replied').notNull().default(false),
    entryBy: text('entry_by').notNull(),
    ...timestamps(),
  },
  (t) => [uniqueIndex('tickets_tenant_seq_uq').on(t.tenantId, t.seq), index('tickets_tenant_created_idx').on(t.tenantId, t.createdAt)],
);
