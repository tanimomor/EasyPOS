import { index, pgTable, text, uuid } from 'drizzle-orm/pg-core';
import { idColumn, tenantIdColumn, timestamps } from '../../db/tenant-columns';
import { tenants } from '../tenants/tenant.schema';
import { products } from './product.schema';

/** One line of Item Barcode Change: lines are only added. */
export const barcodeChanges = pgTable(
  'barcode_changes',
  {
    id: idColumn(),
    tenantId: tenantIdColumn().references(() => tenants.id, { onDelete: 'cascade' }),
    productId: uuid('product_id').notNull().references(() => products.id, { onDelete: 'cascade' }),
    itemName: text('item_name').notNull(),
    firstCode: text('first_code').notNull(),
    previousCode: text('previous_code').notNull(),
    newCode: text('new_code').notNull(),
    entryBy: text('entry_by').notNull(),
    branch: text('branch').notNull(),
    ...timestamps(),
  },
  (t) => [index('barcode_changes_tenant_created_idx').on(t.tenantId, t.createdAt), index('barcode_changes_tenant_product_idx').on(t.tenantId, t.productId)],
);
