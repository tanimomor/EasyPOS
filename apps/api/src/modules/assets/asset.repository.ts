import type { AssetListQuery } from '@easypos/shared';
import { and, desc, eq, or, sql, type SQL } from 'drizzle-orm';
import type { Database } from '../../db/client';
import type { Executor } from '../../db/transaction';
import { likeContains } from '../../lib/like';
import { assets } from './asset.schema';

export type AssetRow = typeof assets.$inferSelect;
export type NewAsset = Omit<typeof assets.$inferInsert, 'id' | 'tenantId' | 'createdAt' | 'updatedAt'>;
export type AssetChange = Partial<Omit<NewAsset, 'seq' | 'code' | 'invoice' | 'status' | 'entryBy'>>;
export type AssetFilter = Omit<AssetListQuery, 'page' | 'limit'> & { limit: number; offset: number };

export interface AssetRepository {
  list(tenantId: string, filter: AssetFilter, tx?: Executor): Promise<{ rows: AssetRow[]; total: number }>;
  findById(tenantId: string, id: string, tx?: Executor): Promise<AssetRow | undefined>;
  nextSeq(tenantId: string, tx?: Executor): Promise<number>;
  create(tenantId: string, data: NewAsset, tx?: Executor): Promise<AssetRow>;
  update(tenantId: string, id: string, data: AssetChange, tx?: Executor): Promise<AssetRow | undefined>;
  setStatus(tenantId: string, id: string, status: string, tx?: Executor): Promise<void>;
}

export class DrizzleAssetRepository implements AssetRepository {
  constructor(private readonly db: Database) {}

  async list(tenantId: string, f: AssetFilter, tx: Executor = this.db) {
    const conditions: Array<SQL | undefined> = [eq(assets.tenantId, tenantId), f.status ? eq(assets.status, f.status) : undefined];
    if (f.search) {
      const like = likeContains(f.search);
      conditions.push(or(sql`${assets.code} ilike ${like}`, sql`${assets.name} ilike ${like}`, sql`${assets.category} ilike ${like}`, sql`${assets.location} ilike ${like}`));
    }
    const where = and(...conditions);
    const [rows, [count]] = await Promise.all([
      tx.select().from(assets).where(where).orderBy(desc(assets.seq)).limit(f.limit).offset(f.offset),
      tx.select({ n: sql<number>`count(*)::int` }).from(assets).where(where),
    ]);
    return { rows, total: count?.n ?? 0 };
  }

  async findById(tenantId: string, id: string, tx: Executor = this.db) {
    const [row] = await tx.select().from(assets).where(and(eq(assets.tenantId, tenantId), eq(assets.id, id))).limit(1);
    return row;
  }

  async nextSeq(tenantId: string, tx: Executor = this.db) {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`${tenantId}:asset`}))`);
    const [row] = await tx.select({ n: sql<number>`coalesce(max(${assets.seq}), 0)::int` }).from(assets).where(eq(assets.tenantId, tenantId));
    return (row?.n ?? 0) + 1;
  }

  async create(tenantId: string, data: NewAsset, tx: Executor = this.db) {
    const [row] = await tx.insert(assets).values({ ...data, tenantId }).returning();
    return row!;
  }

  async update(tenantId: string, id: string, data: AssetChange, tx: Executor = this.db) {
    if (Object.keys(data).length === 0) return this.findById(tenantId, id, tx);
    const [row] = await tx.update(assets).set(data).where(and(eq(assets.tenantId, tenantId), eq(assets.id, id))).returning();
    return row;
  }

  async setStatus(tenantId: string, id: string, status: string, tx: Executor = this.db) {
    await tx.update(assets).set({ status: status as AssetRow['status'] }).where(and(eq(assets.tenantId, tenantId), eq(assets.id, id)));
  }
}
