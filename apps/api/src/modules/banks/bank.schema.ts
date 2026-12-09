import { BANK_ENTRY_DIRECTIONS, BANK_TYPES } from '@easypos/shared';
import { bigint, boolean, index, integer, pgTable, text, uniqueIndex, uuid } from 'drizzle-orm/pg-core';
import { idColumn, tenantIdColumn, timestamps } from '../../db/tenant-columns';
import { tenants } from '../tenants/tenant.schema';

export const bankAccounts = pgTable(
  'bank_accounts',
  {
    id: idColumn(),
    tenantId: tenantIdColumn().references(() => tenants.id, { onDelete: 'cascade' }),
    type: text('type', { enum: BANK_TYPES }).notNull().default('Bank/Card'),
    group: text('group').notNull().default(''),
    accountName: text('account_name').notNull(),
    accountNo: text('account_no').notNull(),
    address: text('address').notNull().default(''),
    knownPerson: text('known_person').notNull().default(''),
    designation: text('designation').notNull().default(''),
    mobile: text('mobile').notNull().default(''),
    opening: bigint('opening', { mode: 'number' }).notNull().default(0),
    isDefault: boolean('is_default').notNull().default(false),
    active: boolean('active').notNull().default(true),
    entryBy: text('entry_by').notNull(),
    ...timestamps(),
  },
  (t) => [index('bank_accounts_tenant_created_idx').on(t.tenantId, t.createdAt)],
);

/** A bank receive, payment or charge: money moving through one bank account. Rows are only added. */
export const bankEntries = pgTable(
  'bank_entries',
  {
    id: idColumn(),
    tenantId: tenantIdColumn().references(() => tenants.id, { onDelete: 'cascade' }),
    direction: text('direction', { enum: BANK_ENTRY_DIRECTIONS }).notNull(),
    seq: integer('seq').notNull(),
    invoiceNo: text('invoice_no').notNull(),
    date: text('date').notNull(),
    bankId: uuid('bank_id').notNull().references(() => bankAccounts.id, { onDelete: 'restrict' }),
    bankName: text('bank_name').notNull(),
    accountNo: text('account_no').notNull(),
    address: text('address').notNull().default(''),
    payMode: text('pay_mode').notNull(),
    amount: bigint('amount', { mode: 'number' }).notNull(),
    remarks: text('remarks').notNull().default(''),
    chargeType: text('charge_type').notNull().default(''),
    entryBy: text('entry_by').notNull(),
    ...timestamps(),
  },
  (t) => [
    uniqueIndex('bank_entries_tenant_dir_seq_uq').on(t.tenantId, t.direction, t.seq),
    index('bank_entries_tenant_dir_date_idx').on(t.tenantId, t.direction, t.date),
    index('bank_entries_tenant_bank_idx').on(t.tenantId, t.bankId),
  ],
);
