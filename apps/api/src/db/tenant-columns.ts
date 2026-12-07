import { timestamp, uuid } from 'drizzle-orm/pg-core';

/** Primary key made by the database. */
export const idColumn = () => uuid('id').primaryKey().defaultRandom();

/**
 * Every table that belongs to one shop has this column, and every index on it starts with it
 * (see index-rules.md). Add `.references(() => tenants.id)` in the table that uses it.
 */
export const tenantIdColumn = () => uuid('tenant_id').notNull();

export const timestamps = () => ({
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});
