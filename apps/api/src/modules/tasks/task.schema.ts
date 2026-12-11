import { TASK_PRIORITIES, TASK_STATUSES } from '@easypos/shared';
import { boolean, index, integer, pgTable, text, uniqueIndex, uuid } from 'drizzle-orm/pg-core';
import { idColumn, tenantIdColumn, timestamps } from '../../db/tenant-columns';
import { employees } from '../employees/employee.schema';
import { tenants } from '../tenants/tenant.schema';

export const tasks = pgTable(
  'tasks',
  {
    id: idColumn(),
    tenantId: tenantIdColumn().references(() => tenants.id, { onDelete: 'cascade' }),
    seq: integer('seq').notNull(),
    taskNo: text('task_no').notNull(),
    date: text('date').notNull(),
    remindDate: text('remind_date').notNull().default(''),
    title: text('title').notNull(),
    description: text('description').notNull().default(''),
    priority: text('priority', { enum: TASK_PRIORITIES }).notNull().default('Normal'),
    status: text('status', { enum: TASK_STATUSES }).notNull().default('Pending'),
    completed: boolean('completed').notNull().default(false),
    assignedToId: uuid('assigned_to_id').references(() => employees.id, { onDelete: 'set null' }),
    entryBy: text('entry_by').notNull(),
    ...timestamps(),
  },
  (t) => [uniqueIndex('tasks_tenant_seq_uq').on(t.tenantId, t.seq), index('tasks_tenant_date_idx').on(t.tenantId, t.date)],
);
