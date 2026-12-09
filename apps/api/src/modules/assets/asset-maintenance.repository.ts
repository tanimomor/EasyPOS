import type { AssetMaintenanceListQuery } from '@easypos/shared';
import { and, desc, eq, or, sql, type SQL } from 'drizzle-orm';
import type { Database } from '../../db/client';
import type { Executor } from '../../db/transaction';
import { likeContains } from '../../lib/like';
import { assetMaintenance } from './asset.schema';

export type AssetMaintenanceRow = typeof assetMaintenance.$inferSelect;
export type NewAssetMaintenance = Omit<typeof assetMaintenance.$inferInsert, 'id' | 'tenantId' | 'createdAt' | 'updatedAt'>;
export type AssetMaintenanceFilter = Omit<AssetMaintenanceListQuery, 'page' | 'limit'> & { limit: number; offset: number };

export interface AssetMaintenanceRepository {
  list(tenantId: string, filter: AssetMaintenanceFilter, tx?: Executor): Promise<{ rows: AssetMaintenanceRow[]; total: number }>;
  nextSeq(tenantId: string, tx?: Executor): Promise<number>;
  create(tenantId: string, data: NewAssetMaintenance, tx?: Executor): Promise<AssetMaintenanceRow>;
  remove(tenantId: string, id: string, tx?: Executor): Promise<boolean>;
}

export class DrizzleAssetMaintenanceRepository implements AssetMaintenanceRepository {
  constructor(private readonly db: Database) {}

  async list(tenantId: string, f: AssetMaintenanceFilter, tx: Executor = this.db) {
    const conditions: Array<SQL | undefined> = [eq(assetMaintenance.tenantId, tenantId)];
    if (f.search) {
      const like = likeContains(f.search);
      conditions.push(or(sql`${assetMaintenance.vendor} ilike ${like}`, sql`${assetMaintenance.work} ilike ${like}`, sql`${assetMaintenance.invoice} ilike ${like}`));
    }
    const where = and(...conditions);
    const [rows, [count]] = await Promise.all([
      tx.select().from(assetMaintenance).where(where).orderBy(desc(assetMaintenance.seq)).limit(f.limit).offset(f.offset),
      tx.select({ n: sql<number>`count(*)::int` }).from(assetMaintenance).where(where),
    ]);
    return { rows, total: count?.n ?? 0 };
  }

  async nextSeq(tenantId: string, tx: Executor = this.db) {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`${tenantId}:asset-maintenance`}))`);
    const [row] = await tx.select({ n: sql<number>`coalesce(max(${assetMaintenance.seq}), 0)::int` }).from(assetMaintenance).where(eq(assetMaintenance.tenantId, tenantId));
    return (row?.n ?? 0) + 1;
  }

  async create(tenantId: string, data: NewAssetMaintenance, tx: Executor = this.db) {
    const [row] = await tx.insert(assetMaintenance).values({ ...data, tenantId }).returning();
    return row!;
  }

  async remove(tenantId: string, id: string, tx: Executor = this.db) {
    const rows = await tx.delete(assetMaintenance).where(and(eq(assetMaintenance.tenantId, tenantId), eq(assetMaintenance.id, id))).returning({ id: assetMaintenance.id });
    return rows.length > 0;
  }
}
