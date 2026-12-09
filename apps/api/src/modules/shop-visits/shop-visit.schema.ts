import { SHOP_VISIT_CLIENT_TYPES } from '@easypos/shared';
import { index, pgTable, text } from 'drizzle-orm/pg-core';
import { idColumn, tenantIdColumn, timestamps } from '../../db/tenant-columns';
import { tenants } from '../tenants/tenant.schema';

/** A visit to a saved client or to a new shop (a prospect). Not linked to `clients`: a prospect has no client row yet. */
export const shopVisits = pgTable(
  'shop_visits',
  {
    id: idColumn(),
    tenantId: tenantIdColumn().references(() => tenants.id, { onDelete: 'cascade' }),
    visitDate: text('visit_date').notNull(),
    clientType: text('client_type', { enum: SHOP_VISIT_CLIENT_TYPES }).notNull().default('Client'),
    clientCode: text('client_code').notNull().default(''),
    name: text('name').notNull(),
    mobile: text('mobile').notNull().default(''),
    address: text('address').notNull().default(''),
    visitedBy: text('visited_by').notNull().default(''),
    followUp: text('follow_up').notNull().default(''),
    purpose: text('purpose').notNull().default(''),
    remarks: text('remarks').notNull().default(''),
    entryBy: text('entry_by').notNull(),
    ...timestamps(),
  },
  (t) => [
    index('shop_visits_tenant_date_idx').on(t.tenantId, t.visitDate),
    index('shop_visits_tenant_created_idx').on(t.tenantId, t.createdAt),
  ],
);
