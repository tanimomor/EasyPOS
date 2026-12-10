import { bigint, boolean, index, integer, jsonb, pgTable, text, uniqueIndex } from 'drizzle-orm/pg-core';
import { idColumn, tenantIdColumn, timestamps } from '../../db/tenant-columns';
import { tenants } from '../tenants/tenant.schema';

export const billItems = pgTable(
  'bill_items',
  {
    id: idColumn(),
    tenantId: tenantIdColumn().references(() => tenants.id, { onDelete: 'cascade' }),
    seq: integer('seq').notNull(),
    code: text('code').notNull(),
    name: text('name').notNull(),
    price: bigint('price', { mode: 'number' }).notNull().default(0),
    description: text('description').notNull().default(''),
    active: boolean('active').notNull().default(true),
    entryBy: text('entry_by').notNull(),
    ...timestamps(),
  },
  (t) => [uniqueIndex('bill_items_tenant_seq_uq').on(t.tenantId, t.seq), index('bill_items_tenant_created_idx').on(t.tenantId, t.createdAt)],
);

export const billings = pgTable(
  'billings',
  {
    id: idColumn(),
    tenantId: tenantIdColumn().references(() => tenants.id, { onDelete: 'cascade' }),
    seq: integer('seq').notNull(),
    billNo: text('bill_no').notNull(),
    date: text('date').notNull(),
    clientName: text('client_name').notNull(),
    mobile: text('mobile').notNull().default(''),
    address: text('address').notNull().default(''),
    employee: text('employee').notNull().default(''),
    remarks: text('remarks').notNull().default(''),
    recurring: boolean('recurring').notNull().default(false),
    discountPct: integer('discount_pct'),
    discountAmt: bigint('discount_amt', { mode: 'number' }).notNull().default(0),
    taxPct: integer('tax_pct'),
    taxAmt: bigint('tax_amt', { mode: 'number' }).notNull().default(0),
    qty: integer('qty').notNull(),
    total: bigint('total', { mode: 'number' }).notNull(),
    net: bigint('net', { mode: 'number' }).notNull(),
    lines: jsonb('lines').notNull(),
    entryBy: text('entry_by').notNull(),
    ...timestamps(),
  },
  (t) => [uniqueIndex('billings_tenant_seq_uq').on(t.tenantId, t.seq), index('billings_tenant_date_idx').on(t.tenantId, t.date)],
);

export const billSettings = pgTable(
  'bill_settings',
  {
    id: idColumn(),
    tenantId: tenantIdColumn().references(() => tenants.id, { onDelete: 'cascade' }),
    date: text('date').notNull(),
    month: text('month').notNull(),
    customer: text('customer').notNull(),
    total: bigint('total', { mode: 'number' }).notNull(),
    discountPct: integer('discount_pct'),
    discountAmt: bigint('discount_amt', { mode: 'number' }).notNull().default(0),
    taxPct: integer('tax_pct'),
    taxAmt: bigint('tax_amt', { mode: 'number' }).notNull().default(0),
    net: bigint('net', { mode: 'number' }).notNull(),
    ...timestamps(),
  },
  (t) => [index('bill_settings_tenant_created_idx').on(t.tenantId, t.createdAt)],
);
