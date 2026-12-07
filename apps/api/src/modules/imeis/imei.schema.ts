import { boolean, index, pgTable, text, uniqueIndex, uuid } from 'drizzle-orm/pg-core';
import { idColumn, tenantIdColumn, timestamps } from '../../db/tenant-columns';
import { products } from '../products/product.schema';
import { tenants } from '../tenants/tenant.schema';

/** The serial number of one piece of an item that is tracked by IMEI, and the invoices it went through. */
export const imeis = pgTable(
  'imeis',
  {
    id: idColumn(),
    tenantId: tenantIdColumn().references(() => tenants.id, { onDelete: 'cascade' }),
    serial: text('serial').notNull(),
    productId: uuid('product_id').notNull().references(() => products.id, { onDelete: 'restrict' }),
    isUsed: boolean('is_used').notNull().default(false),
    purchaseInvoice: text('purchase_invoice').notNull().default(''),
    purchaseReturn: text('purchase_return').notNull().default(''),
    salesInvoice: text('sales_invoice').notNull().default(''),
    salesReturn: text('sales_return').notNull().default(''),
    damageInvoice: text('damage_invoice').notNull().default(''),
    ...timestamps(),
  },
  (t) => [uniqueIndex('imeis_tenant_serial_uq').on(t.tenantId, t.serial), index('imeis_tenant_created_idx').on(t.tenantId, t.createdAt)],
);
