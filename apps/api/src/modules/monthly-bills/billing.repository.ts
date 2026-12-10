import type { BillingListQuery } from '@easypos/shared';
import { and, desc, eq, gte, lte, or, sql, type SQL } from 'drizzle-orm';
import type { Database } from '../../db/client';
import type { Executor } from '../../db/transaction';
import { likeContains } from '../../lib/like';
import { billings } from './monthly-bill.schema';

export type BillingRow = typeof billings.$inferSelect;
export type NewBilling = Omit<typeof billings.$inferInsert, 'id' | 'tenantId' | 'createdAt' | 'updatedAt'>;
export type BillingFilter = Omit<BillingListQuery, 'page' | 'limit'> & { limit: number; offset: number };

export interface BillingRepository {
  list(tenantId: string, filter: BillingFilter, tx?: Executor): Promise<{ rows: BillingRow[]; total: number }>;
  nextSeq(tenantId: string, tx?: Executor): Promise<number>;
  create(tenantId: string, data: NewBilling, tx?: Executor): Promise<BillingRow>;
}

export class DrizzleBillingRepository implements BillingRepository {
  constructor(private readonly db: Database) {}

  async list(tenantId: string, f: BillingFilter, tx: Executor = this.db) {
    const conditions: Array<SQL | undefined> = [eq(billings.tenantId, tenantId)];
    if (f.from) conditions.push(gte(billings.date, f.from));
    if (f.to) conditions.push(lte(billings.date, f.to));
    if (f.search) {
      const like = likeContains(f.search);
      conditions.push(or(sql`${billings.clientName} ilike ${like}`, sql`${billings.billNo} ilike ${like}`, sql`${billings.mobile} ilike ${like}`));
    }
    const where = and(...conditions);
    const [rows, [count]] = await Promise.all([
      tx.select().from(billings).where(where).orderBy(desc(billings.seq)).limit(f.limit).offset(f.offset),
      tx.select({ n: sql<number>`count(*)::int` }).from(billings).where(where),
    ]);
    return { rows, total: count?.n ?? 0 };
  }

  async nextSeq(tenantId: string, tx: Executor = this.db) {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`${tenantId}:billing`}))`);
    const [row] = await tx.select({ n: sql<number>`coalesce(max(${billings.seq}), 0)::int` }).from(billings).where(eq(billings.tenantId, tenantId));
    return (row?.n ?? 0) + 1;
  }

  async create(tenantId: string, data: NewBilling, tx: Executor = this.db) {
    const [row] = await tx.insert(billings).values({ ...data, tenantId }).returning();
    return row!;
  }
}
