import { CHECK_ENTRY_DIRECTIONS, CHECK_ENTRY_MODES, PENDING_CHECK_TYPES } from '@easypos/shared';
import { bigint, index, integer, pgTable, text, uniqueIndex, uuid } from 'drizzle-orm/pg-core';
import { idColumn, tenantIdColumn, timestamps } from '../../db/tenant-columns';
import { bankAccounts } from '../banks/bank.schema';
import { tenants } from '../tenants/tenant.schema';

/** A check held for a customer (to receive) or a supplier (to send), tracked until it clears. */
export const pendingChecks = pgTable(
  'pending_checks',
  {
    id: idColumn(),
    tenantId: tenantIdColumn().references(() => tenants.id, { onDelete: 'cascade' }),
    seq: integer('seq').notNull(),
    voucher: text('voucher').notNull(),
    date: text('date').notNull(),
    name: text('name').notNull(),
    mobile: text('mobile').notNull().default(''),
    checkNo: text('check_no').notNull(),
    issueDate: text('issue_date').notNull(),
    type: text('type', { enum: PENDING_CHECK_TYPES }).notNull().default('Receive'),
    amount: bigint('amount', { mode: 'number' }).notNull(),
    entryBy: text('entry_by').notNull(),
    ...timestamps(),
  },
  (t) => [uniqueIndex('pending_checks_tenant_seq_uq').on(t.tenantId, t.seq), index('pending_checks_tenant_date_idx').on(t.tenantId, t.date)],
);

/** A pending check paid out or received, by cash or through one of the shop's banks. */
export const checkEntries = pgTable(
  'check_entries',
  {
    id: idColumn(),
    tenantId: tenantIdColumn().references(() => tenants.id, { onDelete: 'cascade' }),
    direction: text('direction', { enum: CHECK_ENTRY_DIRECTIONS }).notNull(),
    seq: integer('seq').notNull(),
    voucher: text('voucher').notNull(),
    date: text('date').notNull(),
    clientCode: text('client_code').notNull().default(''),
    name: text('name').notNull(),
    address: text('address').notNull().default(''),
    mobile: text('mobile').notNull().default(''),
    checkNo: text('check_no').notNull().default(''),
    balance: bigint('balance', { mode: 'number' }).notNull().default(0),
    mode: text('mode', { enum: CHECK_ENTRY_MODES }).notNull().default('Cash'),
    bankId: uuid('bank_id').references(() => bankAccounts.id, { onDelete: 'restrict' }),
    bankName: text('bank_name').notNull().default(''),
    amount: bigint('amount', { mode: 'number' }).notNull(),
    note: text('note').notNull().default(''),
    entryBy: text('entry_by').notNull(),
    ...timestamps(),
  },
  (t) => [uniqueIndex('check_entries_tenant_dir_seq_uq').on(t.tenantId, t.direction, t.seq), index('check_entries_tenant_dir_date_idx').on(t.tenantId, t.direction, t.date)],
);
