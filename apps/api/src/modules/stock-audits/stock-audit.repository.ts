import type { StockAuditListQuery } from '@easypos/shared';
import { and, desc, eq, sql } from 'drizzle-orm';
import type { Database } from '../../db/client';
import type { Executor } from '../../db/transaction';
import { stockAudits } from './stock-audit.schema';

export type StockAuditRow = typeof stockAudits.$inferSelect;
export type NewStockAudit = Omit<typeof stockAudits.$inferInsert, 'id' | 'tenantId' | 'createdAt' | 'updatedAt'>;
export type StockAuditFilter = Omit<StockAuditListQuery, 'page' | 'limit'> & { limit: number; offset: number };

export interface StockAuditRepository {
  list(tenantId: string, filter: StockAuditFilter, tx?: Executor): Promise<{ rows: StockAuditRow[]; total: number }>;
  findById(tenantId: string, id: string, tx?: Executor): Promise<StockAuditRow | undefined>;
  /** Counting the same item again on the same day replaces the first count. */
  upsert(tenantId: string, data: NewStockAudit, tx?: Executor): Promise<StockAuditRow>;
  update(tenantId: string, id: string, physical: number, tx?: Executor): Promise<StockAuditRow | undefined>;
  remove(tenantId: string, id: string, tx?: Executor): Promise<boolean>;
}

export class DrizzleStockAuditRepository implements StockAuditRepository {
  constructor(private readonly db: Database) {}

  async list(tenantId: string, f: StockAuditFilter, tx: Executor = this.db) {
    const where = and(eq(stockAudits.tenantId, tenantId), f.date ? eq(stockAudits.date, f.date) : undefined);
    const [rows, [count]] = await Promise.all([
      tx.select().from(stockAudits).where(where).orderBy(desc(stockAudits.date), desc(stockAudits.createdAt)).limit(f.limit).offset(f.offset),
      tx.select({ n: sql<number>`count(*)::int` }).from(stockAudits).where(where),
    ]);
    return { rows, total: count?.n ?? 0 };
  }

  async findById(tenantId: string, id: string, tx: Executor = this.db) {
    const [row] = await tx.select().from(stockAudits).where(and(eq(stockAudits.tenantId, tenantId), eq(stockAudits.id, id))).limit(1);
    return row;
  }

  async upsert(tenantId: string, data: NewStockAudit, tx: Executor = this.db) {
    const [row] = await tx
      .insert(stockAudits)
      .values({ ...data, tenantId })
      .onConflictDoUpdate({
        target: [stockAudits.tenantId, stockAudits.date, stockAudits.productId],
        set: { stock: data.stock, physical: data.physical, entryBy: data.entryBy },
      })
      .returning();
    return row!;
  }

  async update(tenantId: string, id: string, physical: number, tx: Executor = this.db) {
    const [row] = await tx.update(stockAudits).set({ physical }).where(and(eq(stockAudits.tenantId, tenantId), eq(stockAudits.id, id))).returning();
    return row;
  }

  async remove(tenantId: string, id: string, tx: Executor = this.db) {
    const rows = await tx.delete(stockAudits).where(and(eq(stockAudits.tenantId, tenantId), eq(stockAudits.id, id))).returning({ id: stockAudits.id });
    return rows.length > 0;
  }
}
