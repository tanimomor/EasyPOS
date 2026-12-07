import { index, integer, pgTable, text, uuid } from 'drizzle-orm/pg-core';
import { STOCK_REASONS } from '@easypos/shared';
import { idColumn, tenantIdColumn, timestamps } from '../../db/tenant-columns';
import { products } from '../products/product.schema';
import { tenants } from '../tenants/tenant.schema';

/**
 * One line of stock coming in (positive) or going out (negative). The stock of an item is the sum of its
 * lines. A line is only ever added: a mistake is put right by another line, never by editing.
 */
export const stockMovements = pgTable(
  'stock_movements',
  {
    id: idColumn(),
    tenantId: tenantIdColumn().references(() => tenants.id, { onDelete: 'cascade' }),
    productId: uuid('product_id').notNull().references(() => products.id, { onDelete: 'cascade' }),
    quantity: integer('quantity').notNull(),
    reason: text('reason', { enum: STOCK_REASONS }).notNull(),
    /** The invoice that caused it. */
    ref: text('ref').notNull().default(''),
    ...timestamps(),
  },
  (t) => [index('stock_movements_tenant_product_idx').on(t.tenantId, t.productId), index('stock_movements_tenant_created_idx').on(t.tenantId, t.createdAt)],
);
