import { index, integer, pgTable, text, uniqueIndex, uuid } from 'drizzle-orm/pg-core';
import { idColumn, tenantIdColumn, timestamps } from '../../db/tenant-columns';
import { products } from '../products/product.schema';
import { tenants } from '../tenants/tenant.schema';

/** Item Transfer: some of one item becomes some of another (a pack opened into pieces, for instance). */
export const itemTransfers = pgTable(
  'item_transfers',
  {
    id: idColumn(),
    tenantId: tenantIdColumn().references(() => tenants.id, { onDelete: 'cascade' }),
    invoiceNo: text('invoice_no').notNull(),
    date: text('date').notNull(),
    remarks: text('remarks').notNull().default(''),
    fromProductId: uuid('from_product_id').notNull().references(() => products.id, { onDelete: 'restrict' }),
    toProductId: uuid('to_product_id').notNull().references(() => products.id, { onDelete: 'restrict' }),
    outQty: integer('out_qty').notNull(),
    outPrice: integer('out_price').notNull(),
    inQty: integer('in_qty').notNull(),
    inPrice: integer('in_price').notNull(),
    entryBy: text('entry_by').notNull(),
    ...timestamps(),
  },
  (t) => [uniqueIndex('item_transfers_tenant_invoice_uq').on(t.tenantId, t.invoiceNo), index('item_transfers_tenant_created_idx').on(t.tenantId, t.createdAt)],
);
