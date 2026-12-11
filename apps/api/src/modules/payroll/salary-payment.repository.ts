import type { SalaryPaymentListQuery } from '@easypos/shared';
import { and, desc, eq, sql } from 'drizzle-orm';
import type { Database } from '../../db/client';
import type { Executor } from '../../db/transaction';
import { salaryPayments } from './payroll.schema';

export type SalaryPaymentRow = typeof salaryPayments.$inferSelect;
export type NewSalaryPayment = Omit<typeof salaryPayments.$inferInsert, 'id' | 'tenantId' | 'createdAt' | 'updatedAt'>;
export type SalaryPaymentChange = Partial<Omit<NewSalaryPayment, 'seq' | 'invoice' | 'entryBy'>>;
export type SalaryPaymentFilter = Omit<SalaryPaymentListQuery, 'page' | 'limit'> & { limit: number; offset: number };

export interface SalaryPaymentRepository {
  list(tenantId: string, filter: SalaryPaymentFilter, tx?: Executor): Promise<{ rows: SalaryPaymentRow[]; total: number }>;
  findById(tenantId: string, id: string, tx?: Executor): Promise<SalaryPaymentRow | undefined>;
  nextSeq(tenantId: string, tx?: Executor): Promise<number>;
  create(tenantId: string, data: NewSalaryPayment, tx?: Executor): Promise<SalaryPaymentRow>;
  update(tenantId: string, id: string, data: SalaryPaymentChange, tx?: Executor): Promise<SalaryPaymentRow | undefined>;
}

export class DrizzleSalaryPaymentRepository implements SalaryPaymentRepository {
  constructor(private readonly db: Database) {}

  async list(tenantId: string, f: SalaryPaymentFilter, tx: Executor = this.db) {
    const where = eq(salaryPayments.tenantId, tenantId);
    const [rows, [count]] = await Promise.all([
      tx.select().from(salaryPayments).where(where).orderBy(desc(salaryPayments.date), desc(salaryPayments.seq)).limit(f.limit).offset(f.offset),
      tx.select({ n: sql<number>`count(*)::int` }).from(salaryPayments).where(where),
    ]);
    return { rows, total: count?.n ?? 0 };
  }

  async findById(tenantId: string, id: string, tx: Executor = this.db) {
    const [row] = await tx.select().from(salaryPayments).where(and(eq(salaryPayments.tenantId, tenantId), eq(salaryPayments.id, id))).limit(1);
    return row;
  }

  async nextSeq(tenantId: string, tx: Executor = this.db) {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`${tenantId}:salary-payment`}))`);
    const [row] = await tx.select({ n: sql<number>`coalesce(max(${salaryPayments.seq}), 0)::int` }).from(salaryPayments).where(eq(salaryPayments.tenantId, tenantId));
    return (row?.n ?? 0) + 1;
  }

  async create(tenantId: string, data: NewSalaryPayment, tx: Executor = this.db) {
    const [row] = await tx.insert(salaryPayments).values({ ...data, tenantId }).returning();
    return row!;
  }

  async update(tenantId: string, id: string, data: SalaryPaymentChange, tx: Executor = this.db) {
    if (Object.keys(data).length === 0) return this.findById(tenantId, id, tx);
    const [row] = await tx.update(salaryPayments).set(data).where(and(eq(salaryPayments.tenantId, tenantId), eq(salaryPayments.id, id))).returning();
    return row;
  }
}
