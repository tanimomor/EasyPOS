import { bigint, index, pgTable, text, uniqueIndex, uuid } from 'drizzle-orm/pg-core';
import { idColumn, tenantIdColumn, timestamps } from '../../db/tenant-columns';
import { products } from '../products/product.schema';
import { tenants } from '../tenants/tenant.schema';

/** One item counted by hand on a day, against the system stock. Nothing here changes the stock. */
export const stockAudits = pgTable(
  'stock_audits',
  {
    id: idColumn(),
    tenantId: tenantIdColumn().references(() => tenants.id, { onDelete: 'cascade' }),
    date: text('date').notNull(),
    productId: uuid('product_id').notNull().references(() => products.id, { onDelete: 'restrict' }),
    stock: bigint('stock', { mode: 'number' }).notNull(),
    physical: bigint('physical', { mode: 'number' }).notNull(),
    entryBy: text('entry_by').notNull(),
    ...timestamps(),
  },
  (t) => [
    // Counting the same item again on the same day replaces the first count, never adds a second row.
    uniqueIndex('stock_audits_tenant_date_product_uq').on(t.tenantId, t.date, t.productId),
    index('stock_audits_tenant_date_idx').on(t.tenantId, t.date),
  ],
);
