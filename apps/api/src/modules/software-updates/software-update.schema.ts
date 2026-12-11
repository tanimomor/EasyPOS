import { SOFTWARE_UPDATE_PRIORITIES } from '@easypos/shared';
import { index, integer, pgTable, text, timestamp, uniqueIndex } from 'drizzle-orm/pg-core';
import { idColumn } from '../../db/tenant-columns';

/** A release note, the same for every shop: not a shop's own data, so no `tenant_id`. Whether a shop has read it lives in `settings`. */
export const softwareUpdates = pgTable(
  'software_updates',
  {
    id: idColumn(),
    number: integer('number').notNull(),
    priority: text('priority', { enum: SOFTWARE_UPDATE_PRIORITIES }).notNull().default('Normal'),
    title: text('title').notNull(),
    body: text('body').notNull(),
    publishedAt: timestamp('published_at', { withTimezone: true }).notNull(),
  },
  (t) => [uniqueIndex('software_updates_number_uq').on(t.number), index('software_updates_published_idx').on(t.publishedAt)],
);
