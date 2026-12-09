import type { AssetDisposalListQuery } from '@easypos/shared';
import { and, desc, eq, or, sql, type SQL } from 'drizzle-orm';
import type { Database } from '../../db/client';
import type { Executor } from '../../db/transaction';
import { likeContains } from '../../lib/like';
import { assetDisposals } from './asset.schema';

export type AssetDisposalRow = typeof assetDisposals.$inferSelect;
export type NewAssetDisposal = Omit<typeof assetDisposals.$inferInsert, 'id' | 'tenantId' | 'createdAt' | 'updatedAt'>;
export type AssetDisposalFilter = Omit<AssetDisposalListQuery, 'page' | 'limit'> & { limit: number; offset: number };

export interface AssetDisposalRepository {
  list(tenantId: string, filter: AssetDisposalFilter, tx?: Executor): Promise<{ rows: AssetDisposalRow[]; total: number }>;
  nextSeq(tenantId: string, tx?: Executor): Promise<number>;
  create(tenantId: string, data: NewAssetDisposal, tx?: Executor): Promise<AssetDisposalRow>;
}

export class DrizzleAssetDisposalRepository implements AssetDisposalRepository {
  constructor(private readonly db: Database) {}

  async list(tenantId: string, f: AssetDisposalFilter, tx: Executor = this.db) {
    const conditions: Array<SQL | undefined> = [eq(assetDisposals.tenantId, tenantId)];
    if (f.search) {
      const like = likeContains(f.search);
      conditions.push(or(sql`${assetDisposals.buyer} ilike ${like}`, sql`${assetDisposals.invoice} ilike ${like}`));
    }
    const where = and(...conditions);
    const [rows, [count]] = await Promise.all([
      tx.select().from(assetDisposals).where(where).orderBy(desc(assetDisposals.seq)).limit(f.limit).offset(f.offset),
      tx.select({ n: sql<number>`count(*)::int` }).from(assetDisposals).where(where),
    ]);
    return { rows, total: count?.n ?? 0 };
  }

  async nextSeq(tenantId: string, tx: Executor = this.db) {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`${tenantId}:asset-disposal`}))`);
    const [row] = await tx.select({ n: sql<number>`coalesce(max(${assetDisposals.seq}), 0)::int` }).from(assetDisposals).where(eq(assetDisposals.tenantId, tenantId));
    return (row?.n ?? 0) + 1;
  }

  async create(tenantId: string, data: NewAssetDisposal, tx: Executor = this.db) {
    const [row] = await tx.insert(assetDisposals).values({ ...data, tenantId }).returning();
    return row!;
  }
}
