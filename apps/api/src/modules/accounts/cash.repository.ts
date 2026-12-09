import type { CashAdjustmentListQuery, CashTransferListQuery } from '@easypos/shared';
import { and, desc, eq, or, sql, type SQL } from 'drizzle-orm';
import type { Database } from '../../db/client';
import type { Executor } from '../../db/transaction';
import { likeContains } from '../../lib/like';
import { cashAdjustments, cashTransfers } from './account.schema';

export type CashTransferRow = typeof cashTransfers.$inferSelect;
export type NewCashTransfer = Omit<typeof cashTransfers.$inferInsert, 'id' | 'tenantId' | 'createdAt' | 'updatedAt'>;
export type CashTransferFilter = Omit<CashTransferListQuery, 'page' | 'limit'> & { limit: number; offset: number };

export type CashAdjustmentRow = typeof cashAdjustments.$inferSelect;
export type NewCashAdjustment = Omit<typeof cashAdjustments.$inferInsert, 'id' | 'tenantId' | 'createdAt' | 'updatedAt'>;
export type CashAdjustmentFilter = Omit<CashAdjustmentListQuery, 'page' | 'limit'> & { limit: number; offset: number };

export interface CashRepository {
  listTransfers(tenantId: string, filter: CashTransferFilter, tx?: Executor): Promise<{ rows: CashTransferRow[]; total: number }>;
  nextTransferSeq(tenantId: string, tx?: Executor): Promise<number>;
  createTransfer(tenantId: string, data: NewCashTransfer, tx?: Executor): Promise<CashTransferRow>;
  removeTransfer(tenantId: string, id: string, tx?: Executor): Promise<boolean>;

  listAdjustments(tenantId: string, filter: CashAdjustmentFilter, tx?: Executor): Promise<{ rows: CashAdjustmentRow[]; total: number }>;
  nextAdjustmentSeq(tenantId: string, tx?: Executor): Promise<number>;
  createAdjustment(tenantId: string, data: NewCashAdjustment, tx?: Executor): Promise<CashAdjustmentRow>;
  removeAdjustment(tenantId: string, id: string, tx?: Executor): Promise<boolean>;
}

export class DrizzleCashRepository implements CashRepository {
  constructor(private readonly db: Database) {}

  async listTransfers(tenantId: string, f: CashTransferFilter, tx: Executor = this.db) {
    const conditions: Array<SQL | undefined> = [eq(cashTransfers.tenantId, tenantId)];
    if (f.search) {
      const like = likeContains(f.search);
      conditions.push(or(sql`${cashTransfers.fromBranch} ilike ${like}`, sql`${cashTransfers.toBranch} ilike ${like}`, sql`${cashTransfers.invoice} ilike ${like}`));
    }
    const where = and(...conditions);
    const [rows, [count]] = await Promise.all([
      tx.select().from(cashTransfers).where(where).orderBy(desc(cashTransfers.seq)).limit(f.limit).offset(f.offset),
      tx.select({ n: sql<number>`count(*)::int` }).from(cashTransfers).where(where),
    ]);
    return { rows, total: count?.n ?? 0 };
  }

  async nextTransferSeq(tenantId: string, tx: Executor = this.db) {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`${tenantId}:cash-transfer`}))`);
    const [row] = await tx.select({ n: sql<number>`coalesce(max(${cashTransfers.seq}), 0)::int` }).from(cashTransfers).where(eq(cashTransfers.tenantId, tenantId));
    return (row?.n ?? 0) + 1;
  }

  async createTransfer(tenantId: string, data: NewCashTransfer, tx: Executor = this.db) {
    const [row] = await tx.insert(cashTransfers).values({ ...data, tenantId }).returning();
    return row!;
  }

  async removeTransfer(tenantId: string, id: string, tx: Executor = this.db) {
    const rows = await tx.delete(cashTransfers).where(and(eq(cashTransfers.tenantId, tenantId), eq(cashTransfers.id, id))).returning({ id: cashTransfers.id });
    return rows.length > 0;
  }

  async listAdjustments(tenantId: string, f: CashAdjustmentFilter, tx: Executor = this.db) {
    const where = eq(cashAdjustments.tenantId, tenantId);
    const [rows, [count]] = await Promise.all([
      tx.select().from(cashAdjustments).where(where).orderBy(desc(cashAdjustments.seq)).limit(f.limit).offset(f.offset),
      tx.select({ n: sql<number>`count(*)::int` }).from(cashAdjustments).where(where),
    ]);
    return { rows, total: count?.n ?? 0 };
  }

  async nextAdjustmentSeq(tenantId: string, tx: Executor = this.db) {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`${tenantId}:cash-adjustment`}))`);
    const [row] = await tx.select({ n: sql<number>`coalesce(max(${cashAdjustments.seq}), 0)::int` }).from(cashAdjustments).where(eq(cashAdjustments.tenantId, tenantId));
    return (row?.n ?? 0) + 1;
  }

  async createAdjustment(tenantId: string, data: NewCashAdjustment, tx: Executor = this.db) {
    const [row] = await tx.insert(cashAdjustments).values({ ...data, tenantId }).returning();
    return row!;
  }

  async removeAdjustment(tenantId: string, id: string, tx: Executor = this.db) {
    const rows = await tx.delete(cashAdjustments).where(and(eq(cashAdjustments.tenantId, tenantId), eq(cashAdjustments.id, id))).returning({ id: cashAdjustments.id });
    return rows.length > 0;
  }
}
