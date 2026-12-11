import { ROLES, USER_STATUSES } from '@easypos/shared';
import { index, pgTable, text, uniqueIndex } from 'drizzle-orm/pg-core';
import { idColumn, tenantIdColumn, timestamps } from '../../db/tenant-columns';
import { tenants } from '../tenants/tenant.schema';

export const users = pgTable(
  'users',
  {
    id: idColumn(),
    tenantId: tenantIdColumn().references(() => tenants.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    email: text('email').notNull(),
    /** An alternate sign-in ID instead of the email, set from Change Password; null until set. */
    customLoginId: text('custom_login_id'),
    passwordHash: text('password_hash').notNull(),
    role: text('role', { enum: ROLES }).notNull(),
    status: text('status', { enum: USER_STATUSES }).notNull().default('active'),
    ...timestamps(),
  },
  (t) => [
    // One email once per shop; the same email may belong to people in different shops.
    uniqueIndex('users_tenant_email_uq').on(t.tenantId, t.email),
    uniqueIndex('users_tenant_login_id_uq').on(t.tenantId, t.customLoginId),
    index('users_tenant_created_idx').on(t.tenantId, t.createdAt),
  ],
);
