import { COLLECTION_STATUSES, DOWNTIME_TYPES, DRIVER_STATUSES, PAY_BY, PAY_STATUSES, VEHICLE_STATUSES } from '@easypos/shared';
import { bigint, boolean, index, integer, pgTable, text, uniqueIndex, uuid } from 'drizzle-orm/pg-core';
import { idColumn, tenantIdColumn, timestamps } from '../../db/tenant-columns';
import { tenants } from '../tenants/tenant.schema';

export const drivers = pgTable(
  'drivers',
  {
    id: idColumn(),
    tenantId: tenantIdColumn().references(() => tenants.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    mobile: text('mobile').notNull().default(''),
    nid: text('nid').notNull().default(''),
    status: text('status', { enum: DRIVER_STATUSES }).notNull().default('Active'),
    licenseNo: text('license_no').notNull().default(''),
    licenseExpiry: text('license_expiry').notNull().default(''),
    joinDate: text('join_date').notNull().default(''),
    deposit: bigint('deposit', { mode: 'number' }).notNull().default(0),
    address: text('address').notNull().default(''),
    guarantor: text('guarantor').notNull().default(''),
    guarantorMobile: text('guarantor_mobile').notNull().default(''),
    note: text('note').notNull().default(''),
    ...timestamps(),
  },
  (t) => [index('drivers_tenant_created_idx').on(t.tenantId, t.createdAt)],
);

export const vehicles = pgTable(
  'vehicles',
  {
    id: idColumn(),
    tenantId: tenantIdColumn().references(() => tenants.id, { onDelete: 'cascade' }),
    number: text('number').notNull(),
    model: text('model').notNull().default(''),
    dailyTarget: bigint('daily_target', { mode: 'number' }).notNull().default(0),
    status: text('status', { enum: VEHICLE_STATUSES }).notNull().default('Active'),
    purchaseDate: text('purchase_date').notNull().default(''),
    purchasePrice: bigint('purchase_price', { mode: 'number' }).notNull().default(0),
    note: text('note').notNull().default(''),
    photo: text('photo').notNull().default(''),
    document: text('document').notNull().default(''),
    driverId: uuid('driver_id').references(() => drivers.id, { onDelete: 'set null' }),
    ...timestamps(),
  },
  (t) => [uniqueIndex('vehicles_tenant_number_uq').on(t.tenantId, t.number), index('vehicles_tenant_created_idx').on(t.tenantId, t.createdAt)],
);

export const downtimes = pgTable(
  'vehicle_downtimes',
  {
    id: idColumn(),
    tenantId: tenantIdColumn().references(() => tenants.id, { onDelete: 'cascade' }),
    vehicleId: uuid('vehicle_id').notNull().references(() => vehicles.id, { onDelete: 'restrict' }),
    from: text('from').notNull(),
    restarted: text('restarted').notNull().default(''),
    type: text('type', { enum: DOWNTIME_TYPES }).notNull().default('Full Day'),
    reason: text('reason').notNull(),
    loss: bigint('loss', { mode: 'number' }).notNull().default(0),
    note: text('note').notNull().default(''),
    photo: text('photo').notNull().default(''),
    ...timestamps(),
  },
  (t) => [index('vehicle_downtimes_tenant_from_idx').on(t.tenantId, t.from)],
);

export const collections = pgTable(
  'vehicle_collections',
  {
    id: idColumn(),
    tenantId: tenantIdColumn().references(() => tenants.id, { onDelete: 'cascade' }),
    date: text('date').notNull(),
    vehicleId: uuid('vehicle_id').notNull().references(() => vehicles.id, { onDelete: 'restrict' }),
    driverId: uuid('driver_id').references(() => drivers.id, { onDelete: 'set null' }),
    status: text('status', { enum: COLLECTION_STATUSES }).notNull().default('Worked'),
    deposit: bigint('deposit', { mode: 'number' }).notNull().default(0),
    expense: bigint('expense', { mode: 'number' }).notNull().default(0),
    deposited: boolean('deposited').notNull().default(false),
    remark: text('remark').notNull().default(''),
    photo: text('photo').notNull().default(''),
    ...timestamps(),
  },
  (t) => [index('vehicle_collections_tenant_date_idx').on(t.tenantId, t.date), index('vehicle_collections_tenant_vehicle_idx').on(t.tenantId, t.vehicleId)],
);

export const serviceExpenses = pgTable(
  'vehicle_service_expenses',
  {
    id: idColumn(),
    tenantId: tenantIdColumn().references(() => tenants.id, { onDelete: 'cascade' }),
    seq: integer('seq').notNull(),
    voucher: text('voucher').notNull(),
    date: text('date').notNull(),
    vehicleId: uuid('vehicle_id').notNull().references(() => vehicles.id, { onDelete: 'restrict' }),
    type: text('type').notNull(),
    amount: bigint('amount', { mode: 'number' }).notNull(),
    paidBy: text('paid_by', { enum: PAY_BY }).notNull().default('Owner'),
    payStatus: text('pay_status', { enum: PAY_STATUSES }).notNull().default('Paid'),
    downtimeId: uuid('downtime_id').references(() => downtimes.id, { onDelete: 'set null' }),
    mechanic: text('mechanic').notNull().default(''),
    billNo: text('bill_no').notNull().default(''),
    description: text('description').notNull().default(''),
    photo: text('photo').notNull().default(''),
    entryBy: text('entry_by').notNull(),
    ...timestamps(),
  },
  (t) => [uniqueIndex('vehicle_service_expenses_tenant_seq_uq').on(t.tenantId, t.seq), index('vehicle_service_expenses_tenant_date_idx').on(t.tenantId, t.date)],
);
