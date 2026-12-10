import type { InstallmentListQuery } from '@easypos/shared';
import { and, desc, eq, gte, lte, or, sql, type SQL } from 'drizzle-orm';
import type { Database } from '../../db/client';
import type { Executor } from '../../db/transaction';
import { likeContains } from '../../lib/like';
import { installments } from './installment.schema';

export type InstallmentRow = typeof installments.$inferSelect;
export type NewInstallment = Omit<typeof installments.$inferInsert, 'id' | 'tenantId' | 'createdAt' | 'updatedAt'>;
export type InstallmentChange = Partial<Omit<NewInstallment, 'seq' | 'installmentId'>>;
export type InstallmentFilter = Omit<InstallmentListQuery, 'page' | 'limit'> & { limit: number; offset: number };

export interface InstallmentRepository {
  list(tenantId: string, filter: InstallmentFilter, tx?: Executor): Promise<{ rows: InstallmentRow[]; total: number }>;
  findById(tenantId: string, id: string, tx?: Executor): Promise<InstallmentRow | undefined>;
  nextSeq(tenantId: string, tx?: Executor): Promise<number>;
  create(tenantId: string, data: NewInstallment, tx?: Executor): Promise<InstallmentRow>;
  update(tenantId: string, id: string, data: InstallmentChange, tx?: Executor): Promise<InstallmentRow | undefined>;
}

export class DrizzleInstallmentRepository implements InstallmentRepository {
  constructor(private readonly db: Database) {}

  async list(tenantId: string, f: InstallmentFilter, tx: Executor = this.db) {
    const conditions: Array<SQL | undefined> = [eq(installments.tenantId, tenantId)];
    if (f.from) conditions.push(gte(installments.date, f.from));
    if (f.to) conditions.push(lte(installments.date, f.to));
    if (f.search) {
      const like = likeContains(f.search);
      conditions.push(or(sql`${installments.clientName} ilike ${like}`, sql`${installments.mobile} ilike ${like}`, sql`${installments.installmentId} ilike ${like}`, sql`${installments.invoice} ilike ${like}`));
    }
    const where = and(...conditions);
    const [rows, [count]] = await Promise.all([
      tx.select().from(installments).where(where).orderBy(desc(installments.seq)).limit(f.limit).offset(f.offset),
      tx.select({ n: sql<number>`count(*)::int` }).from(installments).where(where),
    ]);
    return { rows, total: count?.n ?? 0 };
  }

  async findById(tenantId: string, id: string, tx: Executor = this.db) {
    const [row] = await tx.select().from(installments).where(and(eq(installments.tenantId, tenantId), eq(installments.id, id))).limit(1);
    return row;
  }

  async nextSeq(tenantId: string, tx: Executor = this.db) {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`${tenantId}:installment`}))`);
    const [row] = await tx.select({ n: sql<number>`coalesce(max(${installments.seq}), 0)::int` }).from(installments).where(eq(installments.tenantId, tenantId));
    return (row?.n ?? 0) + 1;
  }

  async create(tenantId: string, data: NewInstallment, tx: Executor = this.db) {
    const [row] = await tx.insert(installments).values({ ...data, tenantId }).returning();
    return row!;
  }

  async update(tenantId: string, id: string, data: InstallmentChange, tx: Executor = this.db) {
    if (Object.keys(data).length === 0) return this.findById(tenantId, id, tx);
    const [row] = await tx.update(installments).set(data).where(and(eq(installments.tenantId, tenantId), eq(installments.id, id))).returning();
    return row;
  }
}
