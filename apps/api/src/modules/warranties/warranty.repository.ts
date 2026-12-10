import type { WarrantyListQuery } from '@easypos/shared';
import { and, desc, eq, gte, lte, or, sql, type SQL } from 'drizzle-orm';
import type { Database } from '../../db/client';
import type { Executor } from '../../db/transaction';
import { likeContains } from '../../lib/like';
import { warranties } from './warranty.schema';

export type WarrantyRow = typeof warranties.$inferSelect;
export type NewWarranty = Omit<typeof warranties.$inferInsert, 'id' | 'tenantId' | 'createdAt' | 'updatedAt'>;
export type WarrantyChange = Partial<Omit<NewWarranty, 'seq' | 'wid' | 'productId'>>;
export type WarrantyFilter = Omit<WarrantyListQuery, 'page' | 'limit'> & { limit: number; offset: number };

export interface WarrantyRepository {
  list(tenantId: string, filter: WarrantyFilter, tx?: Executor): Promise<{ rows: WarrantyRow[]; total: number }>;
  findById(tenantId: string, id: string, tx?: Executor): Promise<WarrantyRow | undefined>;
  nextSeq(tenantId: string, tx?: Executor): Promise<number>;
  create(tenantId: string, data: NewWarranty, tx?: Executor): Promise<WarrantyRow>;
  update(tenantId: string, id: string, data: WarrantyChange, tx?: Executor): Promise<WarrantyRow | undefined>;
}

export class DrizzleWarrantyRepository implements WarrantyRepository {
  constructor(private readonly db: Database) {}

  async list(tenantId: string, f: WarrantyFilter, tx: Executor = this.db) {
    const conditions: Array<SQL | undefined> = [eq(warranties.tenantId, tenantId), f.status ? eq(warranties.status, f.status) : undefined];
    if (f.from) conditions.push(gte(warranties.date, f.from));
    if (f.to) conditions.push(lte(warranties.date, f.to));
    if (f.search) {
      const like = likeContains(f.search);
      conditions.push(or(sql`${warranties.customer} ilike ${like}`, sql`${warranties.serial} ilike ${like}`, sql`${warranties.wid} ilike ${like}`, sql`${warranties.mobile} ilike ${like}`));
    }
    const where = and(...conditions);
    const [rows, [count]] = await Promise.all([
      tx.select().from(warranties).where(where).orderBy(desc(warranties.seq)).limit(f.limit).offset(f.offset),
      tx.select({ n: sql<number>`count(*)::int` }).from(warranties).where(where),
    ]);
    return { rows, total: count?.n ?? 0 };
  }

  async findById(tenantId: string, id: string, tx: Executor = this.db) {
    const [row] = await tx.select().from(warranties).where(and(eq(warranties.tenantId, tenantId), eq(warranties.id, id))).limit(1);
    return row;
  }

  async nextSeq(tenantId: string, tx: Executor = this.db) {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`${tenantId}:warranty`}))`);
    const [row] = await tx.select({ n: sql<number>`coalesce(max(${warranties.seq}), 0)::int` }).from(warranties).where(eq(warranties.tenantId, tenantId));
    return (row?.n ?? 0) + 1;
  }

  async create(tenantId: string, data: NewWarranty, tx: Executor = this.db) {
    const [row] = await tx.insert(warranties).values({ ...data, tenantId }).returning();
    return row!;
  }

  async update(tenantId: string, id: string, data: WarrantyChange, tx: Executor = this.db) {
    if (Object.keys(data).length === 0) return this.findById(tenantId, id, tx);
    const [row] = await tx.update(warranties).set(data).where(and(eq(warranties.tenantId, tenantId), eq(warranties.id, id))).returning();
    return row;
  }
}
