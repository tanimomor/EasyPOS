import { CLIENT_ENTRY_KINDS, CLIENT_TYPES } from '@easypos/shared';
import { sql } from 'drizzle-orm';
import { bigint, boolean, index, integer, pgTable, text, uniqueIndex, uuid } from 'drizzle-orm/pg-core';
import { idColumn, tenantIdColumn, timestamps } from '../../db/tenant-columns';
import { tenants } from '../tenants/tenant.schema';

export const roads = pgTable(
  'roads',
  {
    id: idColumn(),
    tenantId: tenantIdColumn().references(() => tenants.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    ...timestamps(),
  },
  (t) => [uniqueIndex('roads_tenant_name_uq').on(t.tenantId, sql`lower(${t.name})`), index('roads_tenant_created_idx').on(t.tenantId, t.createdAt)],
);

/** Customers and suppliers. The balance is not here: it is the opening balance plus the account lines. */
export const clients = pgTable(
  'clients',
  {
    id: idColumn(),
    tenantId: tenantIdColumn().references(() => tenants.id, { onDelete: 'cascade' }),
    seq: integer('seq').notNull(),
    code: text('code').notNull(),
    name: text('name').notNull(),
    type: text('type', { enum: CLIENT_TYPES }).notNull(),
    category: text('category').notNull().default(''),
    mobile: text('mobile').notNull(),
    address: text('address').notNull().default(''),
    openingBalance: bigint('opening_balance', { mode: 'number' }).notNull().default(0),
    creditLimit: bigint('credit_limit', { mode: 'number' }).notNull().default(0),
    district: text('district').notNull().default(''),
    thana: text('thana').notNull().default(''),
    marketer: text('marketer').notNull().default(''),
    roadId: uuid('road_id').references(() => roads.id, { onDelete: 'restrict' }),
    note: text('note').notNull().default(''),
    active: boolean('active').notNull().default(true),
    bank: text('bank').notNull().default(''),
    contactPerson: text('contact_person').notNull().default(''),
    birthDate: text('birth_date').notNull().default(''),
    entryBy: text('entry_by').notNull(),
    ...timestamps(),
  },
  (t) => [
    uniqueIndex('clients_tenant_seq_uq').on(t.tenantId, t.seq),
    index('clients_tenant_created_idx').on(t.tenantId, t.createdAt),
    index('clients_tenant_name_idx').on(t.tenantId, t.name),
  ],
);

/** One line of a client's account: positive means they owe us more. A line is only ever added. */
export const clientEntries = pgTable(
  'client_entries',
  {
    id: idColumn(),
    tenantId: tenantIdColumn().references(() => tenants.id, { onDelete: 'cascade' }),
    clientId: uuid('client_id').notNull().references(() => clients.id, { onDelete: 'restrict' }),
    date: text('date').notNull(),
    kind: text('kind', { enum: CLIENT_ENTRY_KINDS }).notNull(),
    /** The invoice that caused it. */
    ref: text('ref').notNull().default(''),
    amount: bigint('amount', { mode: 'number' }).notNull(),
    ...timestamps(),
  },
  (t) => [index('client_entries_tenant_client_idx').on(t.tenantId, t.clientId)],
);

export const membershipCards = pgTable(
  'membership_cards',
  {
    id: idColumn(),
    tenantId: tenantIdColumn().references(() => tenants.id, { onDelete: 'cascade' }),
    cardNo: text('card_no').notNull(),
    date: text('date').notNull(),
    clientId: uuid('client_id').notNull().references(() => clients.id, { onDelete: 'restrict' }),
    discount: integer('discount').notNull(),
    remarks: text('remarks').notNull().default(''),
    expires: text('expires').notNull().default(''),
    entryBy: text('entry_by').notNull(),
    ...timestamps(),
  },
  (t) => [uniqueIndex('membership_cards_tenant_no_uq').on(t.tenantId, sql`lower(${t.cardNo})`), index('membership_cards_tenant_created_idx').on(t.tenantId, t.createdAt)],
);
