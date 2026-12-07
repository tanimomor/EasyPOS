import { bigint, boolean, integer, text, uuid } from 'drizzle-orm/pg-core';
import { idColumn, tenantIdColumn, timestamps } from './tenant-columns';

const money = (name: string) => bigint(name, { mode: 'number' }).notNull().default(0);

/**
 * The columns purchases and sales share. Each module adds `tenantId`'s and `clientId`'s references.
 * What the client and the item were called is copied in, so an old invoice always prints as it was.
 */
export const documentColumns = () => ({
  id: idColumn(),
  seq: integer('seq').notNull(),
  invoiceNo: text('invoice_no').notNull(),
  date: text('date').notNull(),
  time: text('time').notNull(),
  clientCode: text('client_code').notNull().default(''),
  clientName: text('client_name').notNull(),
  address: text('address').notNull().default(''),
  mobile: text('mobile').notNull().default(''),
  remarks: text('remarks').notNull().default(''),
  transport: money('transport'),
  others: money('others'),
  discount: money('discount'),
  cash: money('cash'),
  total: money('total'),
  billingTotal: money('billing_total'),
  net: money('net'),
  due: money('due'),
  status: text('status').notNull(),
  orderId: uuid('order_id'),
  orderQty: integer('order_qty').notNull().default(0),
  refId: uuid('ref_id'),
  employee: text('employee').notNull().default(''),
  payMode: text('pay_mode').notNull().default('Cash'),
  delivered: boolean('delivered').notNull().default(false),
  entryBy: text('entry_by').notNull(),
  ...timestamps(),
});

/** The columns of a row of an invoice. Each module adds `documentId`'s and `productId`'s references. */
export const documentLineColumns = () => ({
  id: idColumn(),
  tenantId: tenantIdColumn(),
  position: integer('position').notNull(),
  code: text('code').notNull(),
  name: text('name').notNull(),
  unit: text('unit').notNull().default(''),
  category: text('category').notNull().default(''),
  qty: integer('qty').notNull(),
  damageQty: integer('damage_qty').notNull().default(0),
  price: money('price'),
  discount: money('discount'),
  billingPrice: money('billing_price'),
  retailPrice: money('retail_price'),
  wholesalePrice: money('wholesale_price'),
  note: text('note').notNull().default(''),
});
