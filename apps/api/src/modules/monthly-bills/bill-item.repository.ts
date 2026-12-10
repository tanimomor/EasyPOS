import type { BillItemListQuery } from '@easypos/shared';
import { and, desc, eq, or, sql, type SQL } from 'drizzle-orm';
import type { Database } from '../../db/client';
import type { Executor } from '../../db/transaction';
import { likeContains } from '../../lib/like';
import { billItems } from './monthly-bill.schema';

export type BillItemRow = typeof billItems.$inferSelect;
export type NewBillItem = Omit<typeof billItems.$inferInsert, 'id' | 'tenantId' | 'createdAt' | 'updatedAt'>;
export type BillItemChange = Partial<Omit<NewBillItem, 'seq' | 'code' | 'entryBy'>>;
export type BillItemFilter = Omit<BillItemListQuery, 'page' | 'limit'> & { limit: number; offset: number };

export interface BillItemRepository {
  list(tenantId: string, filter: BillItemFilter, tx?: Executor): Promise<{ rows: BillItemRow[]; total: number }>;
  findById(tenantId: string, id: string, tx?: Executor): Promise<BillItemRow | undefined>;
  nextSeq(tenantId: string, tx?: Executor): Promise<number>;
  create(tenantId: string, data: NewBillItem, tx?: Executor): Promise<BillItemRow>;
  update(tenantId: string, id: string, data: BillItemChange, tx?: Executor): Promise<BillItemRow | undefined>;
}

export class DrizzleBillItemRepository implements BillItemRepository {
  constructor(private readonly db: Database) {}

  async list(tenantId: string, f: BillItemFilter, tx: Executor = this.db) {
    const conditions: Array<SQL | undefined> = [eq(billItems.tenantId, tenantId)];
    if (f.search) {
      const like = likeContains(f.search);
      conditions.push(or(sql`${billItems.name} ilike ${like}`, sql`${billItems.code} ilike ${like}`, sql`${billItems.description} ilike ${like}`));
    }
    const where = and(...conditions);
    const [rows, [count]] = await Promise.all([
      tx.select().from(billItems).where(where).orderBy(desc(billItems.seq)).limit(f.limit).offset(f.offset),
      tx.select({ n: sql<number>`count(*)::int` }).from(billItems).where(where),
    ]);
    return { rows, total: count?.n ?? 0 };
  }

  async findById(tenantId: string, id: string, tx: Executor = this.db) {
    const [row] = await tx.select().from(billItems).where(and(eq(billItems.tenantId, tenantId), eq(billItems.id, id))).limit(1);
    return row;
  }

  async nextSeq(tenantId: string, tx: Executor = this.db) {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`${tenantId}:bill-item`}))`);
    const [row] = await tx.select({ n: sql<number>`coalesce(max(${billItems.seq}), 0)::int` }).from(billItems).where(eq(billItems.tenantId, tenantId));
    return (row?.n ?? 0) + 1;
  }

  async create(tenantId: string, data: NewBillItem, tx: Executor = this.db) {
    const [row] = await tx.insert(billItems).values({ ...data, tenantId }).returning();
    return row!;
  }

  async update(tenantId: string, id: string, data: BillItemChange, tx: Executor = this.db) {
    if (Object.keys(data).length === 0) return this.findById(tenantId, id, tx);
    const [row] = await tx.update(billItems).set(data).where(and(eq(billItems.tenantId, tenantId), eq(billItems.id, id))).returning();
    return row;
  }
}
