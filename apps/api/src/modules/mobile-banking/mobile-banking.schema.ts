import { MB_PERSON_KINDS, MB_SERVICE_TYPES, MB_TYPES } from '@easypos/shared';
import { bigint, boolean, index, integer, pgTable, text, uniqueIndex, uuid } from 'drizzle-orm/pg-core';
import { idColumn, tenantIdColumn, timestamps } from '../../db/tenant-columns';
import { tenants } from '../tenants/tenant.schema';

export const mbServices = pgTable(
  'mb_services',
  {
    id: idColumn(),
    tenantId: tenantIdColumn().references(() => tenants.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    type: text('type', { enum: MB_SERVICE_TYPES }).notNull().default('Mobile Banking'),
    number: text('number').notNull().default(''),
    opening: bigint('opening', { mode: 'number' }).notNull().default(0),
    openingDate: text('opening_date').notNull().default(''),
    order: integer('order').notNull().default(0),
    active: boolean('active').notNull().default(true),
    ...timestamps(),
  },
  (t) => [index('mb_services_tenant_order_idx').on(t.tenantId, t.order)],
);

export const mbEntries = pgTable(
  'mb_entries',
  {
    id: idColumn(),
    tenantId: tenantIdColumn().references(() => tenants.id, { onDelete: 'cascade' }),
    seq: integer('seq').notNull(),
    invoice: text('invoice').notNull(),
    at: text('at').notNull(),
    type: text('type', { enum: MB_TYPES }).notNull(),
    serviceId: uuid('service_id').references(() => mbServices.id, { onDelete: 'restrict' }),
    service: text('service').notNull().default(''),
    party: text('party').notNull().default(''),
    amount: bigint('amount', { mode: 'number' }).notNull(),
    profit: bigint('profit', { mode: 'number' }).notNull().default(0),
    cash: bigint('cash', { mode: 'number' }).notNull().default(0),
    serviceDelta: bigint('service_delta', { mode: 'number' }).notNull().default(0),
    due: bigint('due', { mode: 'number' }).notNull().default(0),
    refNo: text('ref_no').notNull().default(''),
    note: text('note').notNull().default(''),
    entryBy: text('entry_by').notNull(),
    ...timestamps(),
  },
  (t) => [uniqueIndex('mb_entries_tenant_seq_uq').on(t.tenantId, t.seq), index('mb_entries_tenant_at_idx').on(t.tenantId, t.at)],
);

export const mbPeople = pgTable(
  'mb_people',
  {
    id: idColumn(),
    tenantId: tenantIdColumn().references(() => tenants.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    mobile: text('mobile').notNull().default(''),
    kind: text('kind', { enum: MB_PERSON_KINDS }).notNull(),
    amount: bigint('amount', { mode: 'number' }).notNull().default(0),
    lastEntry: text('last_entry').notNull().default(''),
    active: boolean('active').notNull().default(true),
    ...timestamps(),
  },
  (t) => [index('mb_people_tenant_kind_idx').on(t.tenantId, t.kind)],
);
