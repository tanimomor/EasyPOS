import { ACCOUNT_ITEM_TYPES, ACCOUNT_PAY_TYPES, ITEM_WISE_DIRECTIONS, VOUCHER_DIRECTIONS } from '@easypos/shared';
import { bigint, boolean, index, integer, jsonb, pgTable, text, uniqueIndex, uuid } from 'drizzle-orm/pg-core';
import { idColumn, tenantIdColumn, timestamps } from '../../db/tenant-columns';
import { employees } from '../employees/employee.schema';
import { tenants } from '../tenants/tenant.schema';

/** An income or expense head: "Office Rent", "Keyboard Sell". */
export const accountItems = pgTable(
  'account_items',
  {
    id: idColumn(),
    tenantId: tenantIdColumn().references(() => tenants.id, { onDelete: 'cascade' }),
    itemId: integer('item_id').notNull(),
    name: text('name').notNull(),
    type: text('type', { enum: ACCOUNT_ITEM_TYPES }).notNull(),
    group: text('group').notNull().default(''),
    opening: bigint('opening', { mode: 'number' }).notNull().default(0),
    amount: bigint('amount', { mode: 'number' }).notNull().default(0),
    remindDays: text('remind_days').notNull().default(''),
    active: boolean('active').notNull().default(true),
    auto: boolean('auto').notNull().default(false),
    ...timestamps(),
  },
  (t) => [uniqueIndex('account_items_tenant_item_id_uq').on(t.tenantId, t.itemId), index('account_items_tenant_created_idx').on(t.tenantId, t.createdAt)],
);

/** An income or an expense voucher: lines of a head and an amount. The lines are kept together as JSON; they do not move stock. */
export const accountVouchers = pgTable(
  'account_vouchers',
  {
    id: idColumn(),
    tenantId: tenantIdColumn().references(() => tenants.id, { onDelete: 'cascade' }),
    direction: text('direction', { enum: VOUCHER_DIRECTIONS }).notNull(),
    seq: integer('seq').notNull(),
    invoice: text('invoice').notNull(),
    date: text('date').notNull(),
    invoiceType: text('invoice_type').notNull().default(''),
    payType: text('pay_type', { enum: ACCOUNT_PAY_TYPES }).notNull().default('Cash'),
    bankName: text('bank_name').notNull().default(''),
    note: text('note').notNull().default(''),
    cash: bigint('cash', { mode: 'number' }).notNull().default(0),
    total: bigint('total', { mode: 'number' }).notNull(),
    itemNames: text('item_names').notNull(),
    lines: jsonb('lines').notNull(),
    entryBy: text('entry_by').notNull(),
    ...timestamps(),
  },
  (t) => [uniqueIndex('account_vouchers_tenant_dir_seq_uq').on(t.tenantId, t.direction, t.seq), index('account_vouchers_tenant_dir_date_idx').on(t.tenantId, t.direction, t.date)],
);

/** An item-wise income or expense: a client, one item, the money and whether it counts in profit. */
export const itemWiseEntries = pgTable(
  'item_wise_entries',
  {
    id: idColumn(),
    tenantId: tenantIdColumn().references(() => tenants.id, { onDelete: 'cascade' }),
    direction: text('direction', { enum: ITEM_WISE_DIRECTIONS }).notNull(),
    seq: integer('seq').notNull(),
    invoice: text('invoice').notNull(),
    date: text('date').notNull(),
    clientCode: text('client_code').notNull().default(''),
    clientName: text('client_name').notNull(),
    address: text('address').notNull().default(''),
    mobile: text('mobile').notNull().default(''),
    itemCode: text('item_code').notNull().default(''),
    itemName: text('item_name').notNull().default(''),
    mode: text('mode', { enum: ACCOUNT_PAY_TYPES }).notNull().default('Cash'),
    amount: bigint('amount', { mode: 'number' }).notNull(),
    discount: bigint('discount', { mode: 'number' }).notNull().default(0),
    profit: boolean('profit').notNull().default(false),
    remarks: text('remarks').notNull().default(''),
    entryBy: text('entry_by').notNull(),
    ...timestamps(),
  },
  (t) => [uniqueIndex('item_wise_tenant_dir_seq_uq').on(t.tenantId, t.direction, t.seq), index('item_wise_tenant_dir_date_idx').on(t.tenantId, t.direction, t.date)],
);

export const otherBills = pgTable(
  'other_bills',
  {
    id: idColumn(),
    tenantId: tenantIdColumn().references(() => tenants.id, { onDelete: 'cascade' }),
    seq: integer('seq').notNull(),
    invoice: text('invoice').notNull(),
    date: text('date').notNull(),
    name: text('name').notNull().default(''),
    address: text('address').notNull().default(''),
    mobile: text('mobile').notNull().default(''),
    remarks: text('remarks').notNull().default(''),
    cash: bigint('cash', { mode: 'number' }).notNull().default(0),
    total: bigint('total', { mode: 'number' }).notNull(),
    due: bigint('due', { mode: 'number' }).notNull(),
    lines: jsonb('lines').notNull(),
    entryBy: text('entry_by').notNull(),
    ...timestamps(),
  },
  (t) => [uniqueIndex('other_bills_tenant_seq_uq').on(t.tenantId, t.seq), index('other_bills_tenant_date_idx').on(t.tenantId, t.date)],
);

export const cashTransfers = pgTable(
  'cash_transfers',
  {
    id: idColumn(),
    tenantId: tenantIdColumn().references(() => tenants.id, { onDelete: 'cascade' }),
    seq: integer('seq').notNull(),
    invoice: text('invoice').notNull(),
    date: text('date').notNull(),
    fromBranch: text('from_branch').notNull(),
    toBranch: text('to_branch').notNull(),
    amount: bigint('amount', { mode: 'number' }).notNull(),
    entryBy: text('entry_by').notNull(),
    ...timestamps(),
  },
  (t) => [uniqueIndex('cash_transfers_tenant_seq_uq').on(t.tenantId, t.seq), index('cash_transfers_tenant_date_idx').on(t.tenantId, t.date)],
);

export const cashAdjustments = pgTable(
  'cash_adjustments',
  {
    id: idColumn(),
    tenantId: tenantIdColumn().references(() => tenants.id, { onDelete: 'cascade' }),
    seq: integer('seq').notNull(),
    invoice: text('invoice').notNull(),
    date: text('date').notNull(),
    short: bigint('short', { mode: 'number' }).notNull().default(0),
    excess: bigint('excess', { mode: 'number' }).notNull().default(0),
    employeeId: uuid('employee_id').references(() => employees.id, { onDelete: 'set null' }),
    ...timestamps(),
  },
  (t) => [uniqueIndex('cash_adjustments_tenant_seq_uq').on(t.tenantId, t.seq), index('cash_adjustments_tenant_date_idx').on(t.tenantId, t.date)],
);
