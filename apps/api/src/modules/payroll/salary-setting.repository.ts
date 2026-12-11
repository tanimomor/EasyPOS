import type { SalarySettingListQuery } from '@easypos/shared';
import { and, desc, eq, sql } from 'drizzle-orm';
import type { Database } from '../../db/client';
import type { Executor } from '../../db/transaction';
import { salarySettings } from './payroll.schema';

export type SalarySettingRow = typeof salarySettings.$inferSelect;
export type NewSalarySetting = Omit<typeof salarySettings.$inferInsert, 'id' | 'tenantId' | 'createdAt' | 'updatedAt'>;
export type SalarySettingFilter = Omit<SalarySettingListQuery, 'page' | 'limit'> & { limit: number; offset: number };

export interface SalarySettingRepository {
  list(tenantId: string, filter: SalarySettingFilter, tx?: Executor): Promise<{ rows: SalarySettingRow[]; total: number }>;
  create(tenantId: string, data: NewSalarySetting, tx?: Executor): Promise<SalarySettingRow>;
}

export class DrizzleSalarySettingRepository implements SalarySettingRepository {
  constructor(private readonly db: Database) {}

  async list(tenantId: string, f: SalarySettingFilter, tx: Executor = this.db) {
    const where = eq(salarySettings.tenantId, tenantId);
    const [rows, [count]] = await Promise.all([
      tx.select().from(salarySettings).where(where).orderBy(desc(salarySettings.createdAt)).limit(f.limit).offset(f.offset),
      tx.select({ n: sql<number>`count(*)::int` }).from(salarySettings).where(where),
    ]);
    return { rows, total: count?.n ?? 0 };
  }

  async create(tenantId: string, data: NewSalarySetting, tx: Executor = this.db) {
    const [row] = await tx.insert(salarySettings).values({ ...data, tenantId }).returning();
    return row!;
  }
}
