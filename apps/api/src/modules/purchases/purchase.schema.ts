import { PURCHASE_KINDS } from '@easypos/shared';
import { index, pgTable, text, uniqueIndex, uuid } from 'drizzle-orm/pg-core';
import { documentColumns, documentLineColumns } from '../../db/document-columns';
import { tenantIdColumn } from '../../db/tenant-columns';
import { clients } from '../clients/client.schema';
import { products } from '../products/product.schema';
import { tenants } from '../tenants/tenant.schema';

/** Purchase orders, purchases and purchase returns. */
export const purchases = pgTable(
  'purchases',
  {
    ...documentColumns(),
    tenantId: tenantIdColumn().references(() => tenants.id, { onDelete: 'cascade' }),
    kind: text('kind', { enum: PURCHASE_KINDS }).notNull(),
    clientId: uuid('client_id').references(() => clients.id, { onDelete: 'restrict' }),
  },
  (t) => [uniqueIndex('purchases_tenant_kind_seq_uq').on(t.tenantId, t.kind, t.seq), index('purchases_tenant_kind_date_idx').on(t.tenantId, t.kind, t.date)],
);

export const purchaseLines = pgTable(
  'purchase_lines',
  {
    ...documentLineColumns(),
    documentId: uuid('document_id').notNull().references(() => purchases.id, { onDelete: 'cascade' }),
    productId: uuid('product_id').notNull().references(() => products.id, { onDelete: 'restrict' }),
  },
  (t) => [index('purchase_lines_tenant_document_idx').on(t.tenantId, t.documentId)],
);
