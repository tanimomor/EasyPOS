import { bigint, boolean, index, integer, pgTable, text, uniqueIndex } from 'drizzle-orm/pg-core';
import { idColumn, tenantIdColumn, timestamps } from '../../db/tenant-columns';
import { tenants } from '../tenants/tenant.schema';

export const cylinderTests = pgTable(
  'cylinder_tests',
  {
    id: idColumn(),
    tenantId: tenantIdColumn().references(() => tenants.id, { onDelete: 'cascade' }),
    seq: integer('seq').notNull(),
    cert: text('cert').notNull(),
    refNo: text('ref_no').notNull().default(''),
    date: text('date').notNull(),
    serial: text('serial').notNull().default(''),
    owner: text('owner').notNull().default(''),
    ownerPhone: text('owner_phone').notNull().default(''),
    cylinderNo: text('cylinder_no').notNull().default(''),
    size: text('size').notNull().default(''),
    vehicleNo: text('vehicle_no').notNull().default(''),
    pressure: integer('pressure').notNull().default(0),
    seconds: integer('seconds').notNull().default(0),
    peLimit: bigint('pe_limit', { mode: 'number' }).notNull().default(0),
    actual: integer('actual').notNull(),
    totalExp: bigint('total_exp', { mode: 'number' }),
    permExp: bigint('perm_exp', { mode: 'number' }),
    elastic: bigint('elastic', { mode: 'number' }),
    percent: bigint('percent', { mode: 'number' }),
    result: text('result', { enum: ['PASS', 'FAIL'] }).notNull().default('PASS'),
    next: text('next').notNull().default(''),
    steam: boolean('steam').notNull().default(true),
    remark: text('remark').notNull().default(''),
    testedBy: text('tested_by').notNull().default(''),
    approvedBy: text('approved_by').notNull().default(''),
    scan: text('scan').notNull().default(''),
    entryBy: text('entry_by').notNull(),
    ...timestamps(),
  },
  (t) => [uniqueIndex('cylinder_tests_tenant_seq_uq').on(t.tenantId, t.seq), index('cylinder_tests_tenant_date_idx').on(t.tenantId, t.date)],
);
