import type { SrCommissionListQuery } from '@easypos/shared';
import { desc, eq, sql } from 'drizzle-orm';
import type { Database } from '../../db/client';
import type { Executor } from '../../db/transaction';
import { srCommissions } from './payroll.schema';

export type SrCommissionRow = typeof srCommissions.$inferSelect;
export type SrCommissionFilter = Omit<SrCommissionListQuery, 'page' | 'limit'> & { limit: number; offset: number };

export interface SrCommissionRepository {
  list(tenantId: string, filter: SrCommissionFilter, tx?: Executor): Promise<{ rows: SrCommissionRow[]; total: number }>;
}

export class DrizzleSrCommissionRepository implements SrCommissionRepository {
  constructor(private readonly db: Database) {}

  async list(tenantId: string, f: SrCommissionFilter, tx: Executor = this.db) {
    const where = eq(srCommissions.tenantId, tenantId);
    const [rows, [count]] = await Promise.all([
      tx.select().from(srCommissions).where(where).orderBy(desc(srCommissions.date)).limit(f.limit).offset(f.offset),
      tx.select({ n: sql<number>`count(*)::int` }).from(srCommissions).where(where),
    ]);
    return { rows, total: count?.n ?? 0 };
  }
}
