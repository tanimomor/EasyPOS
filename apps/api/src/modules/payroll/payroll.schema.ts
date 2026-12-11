import { bigint, boolean, index, integer, jsonb, pgTable, text, uniqueIndex, uuid } from 'drizzle-orm/pg-core';
import { idColumn, tenantIdColumn, timestamps } from '../../db/tenant-columns';
import { employees } from '../employees/employee.schema';
import { tenants } from '../tenants/tenant.schema';

export const wagesItems = pgTable(
  'wages_items',
  {
    id: idColumn(),
    tenantId: tenantIdColumn().references(() => tenants.id, { onDelete: 'cascade' }),
    seq: integer('seq').notNull(),
    code: text('code').notNull(),
    name: text('name').notNull(),
    price: bigint('price', { mode: 'number' }).notNull().default(0),
    active: boolean('active').notNull().default(true),
    entryBy: text('entry_by').notNull(),
    ...timestamps(),
  },
  (t) => [uniqueIndex('wages_items_tenant_seq_uq').on(t.tenantId, t.seq), index('wages_items_tenant_created_idx').on(t.tenantId, t.createdAt)],
);

export const honoraria = pgTable(
  'honoraria',
  {
    id: idColumn(),
    tenantId: tenantIdColumn().references(() => tenants.id, { onDelete: 'cascade' }),
    seq: integer('seq').notNull(),
    invoice: text('invoice').notNull(),
    date: text('date').notNull(),
    employeeId: uuid('employee_id').references(() => employees.id, { onDelete: 'set null' }),
    employeeName: text('employee_name').notNull().default(''),
    remarks: text('remarks').notNull().default(''),
    lines: jsonb('lines').notNull(),
    total: bigint('total', { mode: 'number' }).notNull(),
    entryBy: text('entry_by').notNull(),
    ...timestamps(),
  },
  (t) => [uniqueIndex('honoraria_tenant_seq_uq').on(t.tenantId, t.seq), index('honoraria_tenant_date_idx').on(t.tenantId, t.date)],
);

export const salarySettings = pgTable(
  'salary_settings',
  {
    id: idColumn(),
    tenantId: tenantIdColumn().references(() => tenants.id, { onDelete: 'cascade' }),
    date: text('date').notNull(),
    month: text('month').notNull().default(''),
    settingType: text('setting_type').notNull().default(''),
    employeeType: text('employee_type').notNull().default(''),
    employeeId: uuid('employee_id').references(() => employees.id, { onDelete: 'set null' }),
    employeeName: text('employee_name').notNull().default(''),
    designation: text('designation').notNull().default(''),
    basic: bigint('basic', { mode: 'number' }).notNull().default(0),
    overTime: integer('over_time').notNull().default(0),
    overTimeAmount: bigint('over_time_amount', { mode: 'number' }).notNull().default(0),
    totalSalary: bigint('total_salary', { mode: 'number' }).notNull(),
    absent: integer('absent').notNull().default(0),
    absentAmount: bigint('absent_amount', { mode: 'number' }).notNull().default(0),
    grandTotal: bigint('grand_total', { mode: 'number' }).notNull(),
    all: boolean('all').notNull().default(false),
    ...timestamps(),
  },
  (t) => [index('salary_settings_tenant_created_idx').on(t.tenantId, t.createdAt)],
);

export const salaryPayments = pgTable(
  'salary_payments',
  {
    id: idColumn(),
    tenantId: tenantIdColumn().references(() => tenants.id, { onDelete: 'cascade' }),
    seq: integer('seq').notNull(),
    invoice: text('invoice').notNull(),
    date: text('date').notNull(),
    employeeId: uuid('employee_id').references(() => employees.id, { onDelete: 'set null' }),
    employeeName: text('employee_name').notNull().default(''),
    mobile: text('mobile').notNull().default(''),
    address: text('address').notNull().default(''),
    amount: bigint('amount', { mode: 'number' }).notNull(),
    payMode: text('pay_mode').notNull().default('Cash'),
    note: text('note').notNull().default(''),
    sms: boolean('sms').notNull().default(false),
    entryBy: text('entry_by').notNull(),
    ...timestamps(),
  },
  (t) => [uniqueIndex('salary_payments_tenant_seq_uq').on(t.tenantId, t.seq), index('salary_payments_tenant_date_idx').on(t.tenantId, t.date)],
);

/** One row per date; `marks` holds every employee's P/A/L for that date, so a date is loaded and saved once. */
export const attendance = pgTable(
  'attendance',
  {
    id: idColumn(),
    tenantId: tenantIdColumn().references(() => tenants.id, { onDelete: 'cascade' }),
    date: text('date').notNull(),
    marks: jsonb('marks').notNull(),
    ...timestamps(),
  },
  (t) => [uniqueIndex('attendance_tenant_date_uq').on(t.tenantId, t.date)],
);

/** No entry screen exists for this yet; it only ever gets read. */
export const srCommissions = pgTable(
  'sr_commissions',
  {
    id: idColumn(),
    tenantId: tenantIdColumn().references(() => tenants.id, { onDelete: 'cascade' }),
    period: text('period').notNull(),
    employee: text('employee').notNull(),
    netTotal: bigint('net_total', { mode: 'number' }).notNull().default(0),
    percent: integer('percent').notNull().default(0),
    amount: bigint('amount', { mode: 'number' }).notNull().default(0),
    date: text('date').notNull(),
    ...timestamps(),
  },
  (t) => [index('sr_commissions_tenant_date_idx').on(t.tenantId, t.date)],
);
