import { index, integer, pgTable, text, uniqueIndex, uuid } from 'drizzle-orm/pg-core';
import { idColumn, tenantIdColumn, timestamps } from '../../db/tenant-columns';
import { products } from '../products/product.schema';
import { tenants } from '../tenants/tenant.schema';

/** An offer: an item sold for less between two dates. The percent is kept in hundredths (10.5% is 1050). */
export const discounts = pgTable(
  'discounts',
  {
    id: idColumn(),
    tenantId: tenantIdColumn().references(() => tenants.id, { onDelete: 'cascade' }),
    refNo: text('ref_no').notNull(),
    fromDate: text('from_date').notNull(),
    toDate: text('to_date').notNull(),
    type: text('type', { enum: ['item'] }).notNull(),
    productId: uuid('product_id').notNull().references(() => products.id, { onDelete: 'restrict' }),
    percentHundredths: integer('percent_hundredths').notNull(),
    amount: integer('amount').notNull(),
    ...timestamps(),
  },
  (t) => [uniqueIndex('discounts_tenant_ref_uq').on(t.tenantId, t.refNo), index('discounts_tenant_created_idx').on(t.tenantId, t.createdAt)],
);
