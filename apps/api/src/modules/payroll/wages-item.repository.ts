import type { WagesItemListQuery } from '@easypos/shared';
import { and, desc, eq, or, sql, type SQL } from 'drizzle-orm';
import type { Database } from '../../db/client';
import type { Executor } from '../../db/transaction';
import { likeContains } from '../../lib/like';
import { wagesItems } from './payroll.schema';

export type WagesItemRow = typeof wagesItems.$inferSelect;
export type NewWagesItem = Omit<typeof wagesItems.$inferInsert, 'id' | 'tenantId' | 'createdAt' | 'updatedAt'>;
export type WagesItemChange = Partial<Omit<NewWagesItem, 'seq' | 'code' | 'entryBy'>>;
export type WagesItemFilter = Omit<WagesItemListQuery, 'page' | 'limit'> & { limit: number; offset: number };

export interface WagesItemRepository {
  list(tenantId: string, filter: WagesItemFilter, tx?: Executor): Promise<{ rows: WagesItemRow[]; total: number }>;
  findById(tenantId: string, id: string, tx?: Executor): Promise<WagesItemRow | undefined>;
  nextSeq(tenantId: string, tx?: Executor): Promise<number>;
  create(tenantId: string, data: NewWagesItem, tx?: Executor): Promise<WagesItemRow>;
  update(tenantId: string, id: string, data: WagesItemChange, tx?: Executor): Promise<WagesItemRow | undefined>;
}

export class DrizzleWagesItemRepository implements WagesItemRepository {
  constructor(private readonly db: Database) {}

  async list(tenantId: string, f: WagesItemFilter, tx: Executor = this.db) {
    const conditions: Array<SQL | undefined> = [eq(wagesItems.tenantId, tenantId)];
    if (f.search) {
      const like = likeContains(f.search);
      conditions.push(or(sql`${wagesItems.name} ilike ${like}`, sql`${wagesItems.code} ilike ${like}`));
    }
    const where = and(...conditions);
    const [rows, [count]] = await Promise.all([
      tx.select().from(wagesItems).where(where).orderBy(desc(wagesItems.seq)).limit(f.limit).offset(f.offset),
      tx.select({ n: sql<number>`count(*)::int` }).from(wagesItems).where(where),
    ]);
    return { rows, total: count?.n ?? 0 };
  }

  async findById(tenantId: string, id: string, tx: Executor = this.db) {
    const [row] = await tx.select().from(wagesItems).where(and(eq(wagesItems.tenantId, tenantId), eq(wagesItems.id, id))).limit(1);
    return row;
  }

  async nextSeq(tenantId: string, tx: Executor = this.db) {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`${tenantId}:wages-item`}))`);
    const [row] = await tx.select({ n: sql<number>`coalesce(max(${wagesItems.seq}), 0)::int` }).from(wagesItems).where(eq(wagesItems.tenantId, tenantId));
    return (row?.n ?? 0) + 1;
  }

  async create(tenantId: string, data: NewWagesItem, tx: Executor = this.db) {
    const [row] = await tx.insert(wagesItems).values({ ...data, tenantId }).returning();
    return row!;
  }

  async update(tenantId: string, id: string, data: WagesItemChange, tx: Executor = this.db) {
    if (Object.keys(data).length === 0) return this.findById(tenantId, id, tx);
    const [row] = await tx.update(wagesItems).set(data).where(and(eq(wagesItems.tenantId, tenantId), eq(wagesItems.id, id))).returning();
    return row;
  }
}
