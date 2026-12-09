import { ASSET_DISPOSAL_TYPES, ASSET_STATUSES, BANK_PAY_MODES } from '@easypos/shared';
import { bigint, index, integer, pgTable, text, uniqueIndex, uuid } from 'drizzle-orm/pg-core';
import { idColumn, tenantIdColumn, timestamps } from '../../db/tenant-columns';
import { tenants } from '../tenants/tenant.schema';

export const assets = pgTable(
  'assets',
  {
    id: idColumn(),
    tenantId: tenantIdColumn().references(() => tenants.id, { onDelete: 'cascade' }),
    seq: integer('seq').notNull(),
    code: text('code').notNull(),
    invoice: text('invoice').notNull(),
    name: text('name').notNull(),
    category: text('category').notNull().default(''),
    qty: integer('qty').notNull().default(1),
    brand: text('brand').notNull().default(''),
    serial: text('serial').notNull().default(''),
    purchaseDate: text('purchase_date').notNull(),
    responsible: text('responsible').notNull().default(''),
    location: text('location').notNull().default(''),
    payMode: text('pay_mode', { enum: BANK_PAY_MODES }).notNull().default('Cash'),
    cost: bigint('cost', { mode: 'number' }).notNull(),
    depreciation: integer('depreciation').notNull().default(0),
    salvage: bigint('salvage', { mode: 'number' }).notNull().default(0),
    remarks: text('remarks').notNull().default(''),
    photo: text('photo').notNull().default(''),
    document: text('document').notNull().default(''),
    status: text('status', { enum: ASSET_STATUSES }).notNull().default('Active'),
    entryBy: text('entry_by').notNull(),
    ...timestamps(),
  },
  (t) => [uniqueIndex('assets_tenant_seq_uq').on(t.tenantId, t.seq), index('assets_tenant_created_idx').on(t.tenantId, t.createdAt)],
);

export const assetMaintenance = pgTable(
  'asset_maintenance',
  {
    id: idColumn(),
    tenantId: tenantIdColumn().references(() => tenants.id, { onDelete: 'cascade' }),
    seq: integer('seq').notNull(),
    invoice: text('invoice').notNull(),
    date: text('date').notNull(),
    assetId: uuid('asset_id').notNull().references(() => assets.id, { onDelete: 'restrict' }),
    vendor: text('vendor').notNull().default(''),
    work: text('work').notNull(),
    payMode: text('pay_mode', { enum: BANK_PAY_MODES }).notNull().default('Cash'),
    amount: bigint('amount', { mode: 'number' }).notNull(),
    remarks: text('remarks').notNull().default(''),
    entryBy: text('entry_by').notNull(),
    ...timestamps(),
  },
  (t) => [uniqueIndex('asset_maintenance_tenant_seq_uq').on(t.tenantId, t.seq), index('asset_maintenance_tenant_date_idx').on(t.tenantId, t.date)],
);

export const assetDisposals = pgTable(
  'asset_disposals',
  {
    id: idColumn(),
    tenantId: tenantIdColumn().references(() => tenants.id, { onDelete: 'cascade' }),
    seq: integer('seq').notNull(),
    invoice: text('invoice').notNull(),
    date: text('date').notNull(),
    assetId: uuid('asset_id').notNull().references(() => assets.id, { onDelete: 'restrict' }),
    type: text('type', { enum: ASSET_DISPOSAL_TYPES }).notNull(),
    buyer: text('buyer').notNull().default(''),
    receiveMode: text('receive_mode', { enum: BANK_PAY_MODES }).notNull().default('Cash'),
    bookValue: bigint('book_value', { mode: 'number' }).notNull(),
    amount: bigint('amount', { mode: 'number' }).notNull(),
    gain: bigint('gain', { mode: 'number' }).notNull(),
    remarks: text('remarks').notNull().default(''),
    entryBy: text('entry_by').notNull(),
    ...timestamps(),
  },
  (t) => [uniqueIndex('asset_disposals_tenant_seq_uq').on(t.tenantId, t.seq), index('asset_disposals_tenant_date_idx').on(t.tenantId, t.date)],
);
