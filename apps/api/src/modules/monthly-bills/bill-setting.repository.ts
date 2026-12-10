import type { BillSettingListQuery } from '@easypos/shared';
import { desc, eq, sql } from 'drizzle-orm';
import type { Database } from '../../db/client';
import type { Executor } from '../../db/transaction';
import { billSettings } from './monthly-bill.schema';

export type BillSettingRow = typeof billSettings.$inferSelect;
export type NewBillSetting = Omit<typeof billSettings.$inferInsert, 'id' | 'tenantId' | 'createdAt' | 'updatedAt'>;
export type BillSettingFilter = Omit<BillSettingListQuery, 'page' | 'limit'> & { limit: number; offset: number };

export interface BillSettingRepository {
  list(tenantId: string, filter: BillSettingFilter, tx?: Executor): Promise<{ rows: BillSettingRow[]; total: number }>;
  create(tenantId: string, data: NewBillSetting, tx?: Executor): Promise<BillSettingRow>;
}

export class DrizzleBillSettingRepository implements BillSettingRepository {
  constructor(private readonly db: Database) {}

  async list(tenantId: string, f: BillSettingFilter, tx: Executor = this.db) {
    const where = eq(billSettings.tenantId, tenantId);
    const [rows, [count]] = await Promise.all([
      tx.select().from(billSettings).where(where).orderBy(desc(billSettings.createdAt)).limit(f.limit).offset(f.offset),
      tx.select({ n: sql<number>`count(*)::int` }).from(billSettings).where(where),
    ]);
    return { rows, total: count?.n ?? 0 };
  }

  async create(tenantId: string, data: NewBillSetting, tx: Executor = this.db) {
    const [row] = await tx.insert(billSettings).values({ ...data, tenantId }).returning();
    return row!;
  }
}
