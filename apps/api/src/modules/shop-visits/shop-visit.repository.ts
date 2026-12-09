import type { ShopVisitListQuery } from '@easypos/shared';
import { and, desc, eq, gte, lte, or, sql, type SQL } from 'drizzle-orm';
import type { Database } from '../../db/client';
import type { Executor } from '../../db/transaction';
import { likeContains } from '../../lib/like';
import { shopVisits } from './shop-visit.schema';

export type ShopVisitRow = typeof shopVisits.$inferSelect;
export type NewShopVisit = Omit<typeof shopVisits.$inferInsert, 'id' | 'tenantId' | 'createdAt' | 'updatedAt'>;
export type ShopVisitChange = Partial<Omit<NewShopVisit, 'entryBy'>>;
export type ShopVisitFilter = Omit<ShopVisitListQuery, 'page' | 'limit'> & { limit: number; offset: number };

export interface ShopVisitRepository {
  list(tenantId: string, filter: ShopVisitFilter, tx?: Executor): Promise<{ rows: ShopVisitRow[]; total: number }>;
  findById(tenantId: string, id: string, tx?: Executor): Promise<ShopVisitRow | undefined>;
  create(tenantId: string, data: NewShopVisit, tx?: Executor): Promise<ShopVisitRow>;
  update(tenantId: string, id: string, data: ShopVisitChange, tx?: Executor): Promise<ShopVisitRow | undefined>;
  remove(tenantId: string, id: string, tx?: Executor): Promise<boolean>;
}

export class DrizzleShopVisitRepository implements ShopVisitRepository {
  constructor(private readonly db: Database) {}

  async list(tenantId: string, f: ShopVisitFilter, tx: Executor = this.db) {
    const conditions: Array<SQL | undefined> = [eq(shopVisits.tenantId, tenantId)];
    if (f.search) {
      const like = likeContains(f.search);
      conditions.push(or(sql`${shopVisits.name} ilike ${like}`, sql`${shopVisits.mobile} ilike ${like}`, sql`${shopVisits.visitedBy} ilike ${like}`, sql`${shopVisits.purpose} ilike ${like}`));
    }
    if (f.from) conditions.push(gte(shopVisits.visitDate, f.from));
    if (f.to) conditions.push(lte(shopVisits.visitDate, f.to));
    const where = and(...conditions);
    const [rows, [count]] = await Promise.all([
      tx.select().from(shopVisits).where(where).orderBy(desc(shopVisits.visitDate), desc(shopVisits.createdAt)).limit(f.limit).offset(f.offset),
      tx.select({ n: sql<number>`count(*)::int` }).from(shopVisits).where(where),
    ]);
    return { rows, total: count?.n ?? 0 };
  }

  async findById(tenantId: string, id: string, tx: Executor = this.db) {
    const [row] = await tx.select().from(shopVisits).where(and(eq(shopVisits.tenantId, tenantId), eq(shopVisits.id, id))).limit(1);
    return row;
  }

  async create(tenantId: string, data: NewShopVisit, tx: Executor = this.db) {
    const [row] = await tx.insert(shopVisits).values({ ...data, tenantId }).returning();
    return row!;
  }

  async update(tenantId: string, id: string, data: ShopVisitChange, tx: Executor = this.db) {
    if (Object.keys(data).length === 0) return this.findById(tenantId, id, tx);
    const [row] = await tx.update(shopVisits).set(data).where(and(eq(shopVisits.tenantId, tenantId), eq(shopVisits.id, id))).returning();
    return row;
  }

  async remove(tenantId: string, id: string, tx: Executor = this.db) {
    const rows = await tx.delete(shopVisits).where(and(eq(shopVisits.tenantId, tenantId), eq(shopVisits.id, id))).returning({ id: shopVisits.id });
    return rows.length > 0;
  }
}
