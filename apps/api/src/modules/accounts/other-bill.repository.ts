import type { OtherBillListQuery } from '@easypos/shared';
import { and, desc, eq, gte, lte, or, sql, type SQL } from 'drizzle-orm';
import type { Database } from '../../db/client';
import type { Executor } from '../../db/transaction';
import { likeContains } from '../../lib/like';
import { otherBills } from './account.schema';

export type OtherBillRow = typeof otherBills.$inferSelect;
export type NewOtherBill = Omit<typeof otherBills.$inferInsert, 'id' | 'tenantId' | 'createdAt' | 'updatedAt'>;
export type OtherBillFilter = Omit<OtherBillListQuery, 'page' | 'limit'> & { limit: number; offset: number };

export interface OtherBillRepository {
  list(tenantId: string, filter: OtherBillFilter, tx?: Executor): Promise<{ rows: OtherBillRow[]; total: number }>;
  nextSeq(tenantId: string, tx?: Executor): Promise<number>;
  create(tenantId: string, data: NewOtherBill, tx?: Executor): Promise<OtherBillRow>;
}

export class DrizzleOtherBillRepository implements OtherBillRepository {
  constructor(private readonly db: Database) {}

  async list(tenantId: string, f: OtherBillFilter, tx: Executor = this.db) {
    const conditions: Array<SQL | undefined> = [eq(otherBills.tenantId, tenantId)];
    if (f.from) conditions.push(gte(otherBills.date, f.from));
    if (f.to) conditions.push(lte(otherBills.date, f.to));
    if (f.search) {
      const like = likeContains(f.search);
      conditions.push(or(sql`${otherBills.name} ilike ${like}`, sql`${otherBills.invoice} ilike ${like}`, sql`${otherBills.mobile} ilike ${like}`));
    }
    const where = and(...conditions);
    const [rows, [count]] = await Promise.all([
      tx.select().from(otherBills).where(where).orderBy(desc(otherBills.seq)).limit(f.limit).offset(f.offset),
      tx.select({ n: sql<number>`count(*)::int` }).from(otherBills).where(where),
    ]);
    return { rows, total: count?.n ?? 0 };
  }

  async nextSeq(tenantId: string, tx: Executor = this.db) {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`${tenantId}:other-bill`}))`);
    const [row] = await tx.select({ n: sql<number>`coalesce(max(${otherBills.seq}), 0)::int` }).from(otherBills).where(eq(otherBills.tenantId, tenantId));
    return (row?.n ?? 0) + 1;
  }

  async create(tenantId: string, data: NewOtherBill, tx: Executor = this.db) {
    const [row] = await tx.insert(otherBills).values({ ...data, tenantId }).returning();
    return row!;
  }
}
