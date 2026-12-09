import { index, integer, pgTable, text, uniqueIndex, boolean, uuid } from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';
import { idColumn, tenantIdColumn, timestamps } from '../../db/tenant-columns';
import { itemGroups } from '../item-groups/item-group.schema';
import { tenants } from '../tenants/tenant.schema';

/** An item the shop sells. Prices are whole poisha. Stock is not here: it is the sum of the stock movements. */
export const products = pgTable(
  'products',
  {
    id: idColumn(),
    tenantId: tenantIdColumn().references(() => tenants.id, { onDelete: 'cascade' }),
    code: text('code').notNull(),
    name: text('name').notNull(),
    description: text('description').notNull().default(''),
    categoryId: uuid('category_id').notNull().references(() => itemGroups.id, { onDelete: 'restrict' }),
    departmentId: uuid('department_id').notNull().references(() => itemGroups.id, { onDelete: 'restrict' }),
    companyId: uuid('company_id').notNull().references(() => itemGroups.id, { onDelete: 'restrict' }),
    unitId: uuid('unit_id').notNull().references(() => itemGroups.id, { onDelete: 'restrict' }),
    subcategoryId: uuid('subcategory_id').references(() => itemGroups.id, { onDelete: 'restrict' }),
    supplierId: uuid('supplier_id').references(() => itemGroups.id, { onDelete: 'restrict' }),
    purchasePrice: integer('purchase_price').notNull(),
    salesPrice: integer('sales_price').notNull(),
    wholesalePrice: integer('wholesale_price').notNull(),
    active: boolean('active').notNull().default(true),
    expireDate: boolean('expire_date').notNull().default(false),
    boxOrPack: boolean('box_or_pack').notNull().default(false),
    warranty: boolean('warranty').notNull().default(false),
    nonCountStock: boolean('non_count_stock').notNull().default(false),
    imei: boolean('imei').notNull().default(false),
    yard: boolean('yard').notNull().default(false),
    vehicle: boolean('vehicle').notNull().default(false),
    color: boolean('color').notNull().default(false),
    /** The public address of the picture; empty when there is none. */
    imageUrl: text('image_url').notNull().default(''),
    entryBy: text('entry_by').notNull(),
    ...timestamps(),
  },
  (t) => [
    // The counter finds an item by its code: unique in a shop, whatever the letter case.
    uniqueIndex('products_tenant_code_uq').on(t.tenantId, sql`lower(${t.code})`),
    index('products_tenant_created_idx').on(t.tenantId, t.createdAt),
    index('products_tenant_name_idx').on(t.tenantId, t.name),
    index('products_tenant_category_idx').on(t.tenantId, t.categoryId),
  ],
);
