import { COUPON_TYPES } from '@easypos/shared';
import { bigint, boolean, index, integer, pgTable, text, uniqueIndex } from 'drizzle-orm/pg-core';
import { idColumn, tenantIdColumn, timestamps } from '../../db/tenant-columns';
import { tenants } from '../tenants/tenant.schema';

export const coupons = pgTable(
  'coupons',
  {
    id: idColumn(),
    tenantId: tenantIdColumn().references(() => tenants.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    code: text('code').notNull(),
    type: text('type', { enum: COUPON_TYPES }).notNull().default('Percent'),
    discount: integer('discount').notNull(),
    usageLimit: integer('usage_limit'),
    used: integer('used').notNull().default(0),
    start: text('start').notNull(),
    end: text('end').notNull(),
    description: text('description').notNull().default(''),
    active: boolean('active').notNull().default(true),
    ...timestamps(),
  },
  (t) => [uniqueIndex('coupons_tenant_code_uq').on(t.tenantId, t.code), index('coupons_tenant_created_idx').on(t.tenantId, t.createdAt)],
);

export const giftCards = pgTable(
  'gift_cards',
  {
    id: idColumn(),
    tenantId: tenantIdColumn().references(() => tenants.id, { onDelete: 'cascade' }),
    cardNo: text('card_no').notNull(),
    customer: text('customer').notNull(),
    issued: text('issued').notNull(),
    expiry: text('expiry').notNull(),
    amount: bigint('amount', { mode: 'number' }).notNull(),
    active: boolean('active').notNull().default(true),
    ...timestamps(),
  },
  (t) => [uniqueIndex('gift_cards_tenant_card_no_uq').on(t.tenantId, t.cardNo), index('gift_cards_tenant_created_idx').on(t.tenantId, t.createdAt)],
);
