import { WARRANTY_STATUSES } from '@easypos/shared';
import { bigint, index, integer, pgTable, text, uuid } from 'drizzle-orm/pg-core';
import { idColumn, tenantIdColumn, timestamps } from '../../db/tenant-columns';
import { products } from '../products/product.schema';
import { tenants } from '../tenants/tenant.schema';

/** A warranty case: one row per product received, grouped by `wid` when several come in together. Moves Pending -> Sent -> Returned -> Delivered. */
export const warranties = pgTable(
  'warranties',
  {
    id: idColumn(),
    tenantId: tenantIdColumn().references(() => tenants.id, { onDelete: 'cascade' }),
    seq: integer('seq').notNull(),
    wid: text('wid').notNull(),
    date: text('date').notNull(),
    clientCode: text('client_code').notNull().default(''),
    customer: text('customer').notNull().default('Cash'),
    mobile: text('mobile').notNull().default(''),
    address: text('address').notNull().default(''),
    productId: uuid('product_id').notNull().references(() => products.id, { onDelete: 'restrict' }),
    serial: text('serial').notNull(),
    newSerial: text('new_serial').notNull().default(''),
    problem: text('problem').notNull().default(''),
    status: text('status', { enum: WARRANTY_STATUSES }).notNull().default('Pending'),
    supplier: text('supplier').notNull().default(''),
    supplierMobile: text('supplier_mobile').notNull().default(''),
    supplierAddress: text('supplier_address').notNull().default(''),
    transport: text('transport').notNull().default(''),
    sentDate: text('sent_date').notNull().default(''),
    returnDate: text('return_date').notNull().default(''),
    returnStatus: text('return_status').notNull().default(''),
    supplierCost: bigint('supplier_cost', { mode: 'number' }).notNull().default(0),
    deliveredDate: text('delivered_date').notNull().default(''),
    total: bigint('total', { mode: 'number' }).notNull().default(0),
    paid: bigint('paid', { mode: 'number' }).notNull().default(0),
    ...timestamps(),
  },
  (t) => [index('warranties_tenant_status_idx').on(t.tenantId, t.status), index('warranties_tenant_date_idx').on(t.tenantId, t.date)],
);
