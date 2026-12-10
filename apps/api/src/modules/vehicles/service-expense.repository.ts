import type { ServiceExpenseListQuery } from '@easypos/shared';
import { and, desc, eq, gte, lte, or, sql, type SQL } from 'drizzle-orm';
import type { Database } from '../../db/client';
import type { Executor } from '../../db/transaction';
import { likeContains } from '../../lib/like';
import { serviceExpenses } from './vehicle.schema';

export type ServiceExpenseRow = typeof serviceExpenses.$inferSelect;
export type NewServiceExpense = Omit<typeof serviceExpenses.$inferInsert, 'id' | 'tenantId' | 'createdAt' | 'updatedAt'>;
export type ServiceExpenseFilter = Omit<ServiceExpenseListQuery, 'page' | 'limit'> & { limit: number; offset: number };

export interface ServiceExpenseRepository {
  list(tenantId: string, filter: ServiceExpenseFilter, tx?: Executor): Promise<{ rows: ServiceExpenseRow[]; total: number }>;
  nextSeq(tenantId: string, tx?: Executor): Promise<number>;
  create(tenantId: string, data: NewServiceExpense, tx?: Executor): Promise<ServiceExpenseRow>;
  remove(tenantId: string, id: string, tx?: Executor): Promise<boolean>;
}

export class DrizzleServiceExpenseRepository implements ServiceExpenseRepository {
  constructor(private readonly db: Database) {}

  async list(tenantId: string, f: ServiceExpenseFilter, tx: Executor = this.db) {
    const conditions: Array<SQL | undefined> = [eq(serviceExpenses.tenantId, tenantId), f.vehicleId ? eq(serviceExpenses.vehicleId, f.vehicleId) : undefined];
    if (f.from) conditions.push(gte(serviceExpenses.date, f.from));
    if (f.to) conditions.push(lte(serviceExpenses.date, f.to));
    if (f.search) {
      const like = likeContains(f.search);
      conditions.push(or(sql`${serviceExpenses.type} ilike ${like}`, sql`${serviceExpenses.mechanic} ilike ${like}`, sql`${serviceExpenses.voucher} ilike ${like}`));
    }
    const where = and(...conditions);
    const [rows, [count]] = await Promise.all([
      tx.select().from(serviceExpenses).where(where).orderBy(desc(serviceExpenses.seq)).limit(f.limit).offset(f.offset),
      tx.select({ n: sql<number>`count(*)::int` }).from(serviceExpenses).where(where),
    ]);
    return { rows, total: count?.n ?? 0 };
  }

  async nextSeq(tenantId: string, tx: Executor = this.db) {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`${tenantId}:vehicle-service-expense`}))`);
    const [row] = await tx.select({ n: sql<number>`coalesce(max(${serviceExpenses.seq}), 0)::int` }).from(serviceExpenses).where(eq(serviceExpenses.tenantId, tenantId));
    return (row?.n ?? 0) + 1;
  }

  async create(tenantId: string, data: NewServiceExpense, tx: Executor = this.db) {
    const [row] = await tx.insert(serviceExpenses).values({ ...data, tenantId }).returning();
    return row!;
  }

  async remove(tenantId: string, id: string, tx: Executor = this.db) {
    const rows = await tx.delete(serviceExpenses).where(and(eq(serviceExpenses.tenantId, tenantId), eq(serviceExpenses.id, id))).returning({ id: serviceExpenses.id });
    return rows.length > 0;
  }
}
