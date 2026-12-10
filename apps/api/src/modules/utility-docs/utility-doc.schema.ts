import { UTILITY_DOC_KINDS } from '@easypos/shared';
import { bigint, boolean, index, integer, jsonb, pgTable, text, uniqueIndex } from 'drizzle-orm/pg-core';
import { idColumn, tenantIdColumn, timestamps } from '../../db/tenant-columns';
import { tenants } from '../tenants/tenant.schema';

/** A transfer, a quotation, a chalan or a damage report: a paper document of lines. Its lines are kept as JSON; they move no stock. */
export const utilityDocs = pgTable(
  'utility_docs',
  {
    id: idColumn(),
    tenantId: tenantIdColumn().references(() => tenants.id, { onDelete: 'cascade' }),
    kind: text('kind', { enum: UTILITY_DOC_KINDS }).notNull(),
    seq: integer('seq').notNull(),
    invoice: text('invoice').notNull(),
    date: text('date').notNull(),
    fromBranch: text('from_branch').notNull().default(''),
    toBranch: text('to_branch').notNull().default(''),
    clientCode: text('client_code').notNull().default(''),
    clientName: text('client_name').notNull().default('Cash'),
    mobile: text('mobile').notNull().default(''),
    address: text('address').notNull().default(''),
    damageType: text('damage_type').notNull().default(''),
    remarks: text('remarks').notNull().default(''),
    transport: bigint('transport', { mode: 'number' }).notNull().default(0),
    others: bigint('others', { mode: 'number' }).notNull().default(0),
    discountPct: integer('discount_pct'),
    discountAmt: bigint('discount_amt', { mode: 'number' }).notNull().default(0),
    cash: bigint('cash', { mode: 'number' }).notNull().default(0),
    cashAuto: boolean('cash_auto').notNull().default(false),
    total: bigint('total', { mode: 'number' }).notNull(),
    net: bigint('net', { mode: 'number' }).notNull(),
    due: bigint('due', { mode: 'number' }).notNull(),
    itemCount: integer('item_count').notNull(),
    totalQty: integer('total_qty').notNull(),
    lines: jsonb('lines').notNull(),
    entryBy: text('entry_by').notNull(),
    ...timestamps(),
  },
  (t) => [uniqueIndex('utility_docs_tenant_kind_seq_uq').on(t.tenantId, t.kind, t.seq), index('utility_docs_tenant_kind_date_idx').on(t.tenantId, t.kind, t.date)],
);
