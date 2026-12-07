import type { TransferListQuery } from '@easypos/shared';
import { and, desc, eq, gte, lte, sql } from 'drizzle-orm';
import type { Database } from '../../db/client';
import type { Executor } from '../../db/transaction';
import { itemTransfers } from './transfer.schema';

export type TransferRow = typeof itemTransfers.$inferSelect;
export type NewTransfer = Omit<typeof itemTransfers.$inferInsert, 'id' | 'tenantId' | 'createdAt' | 'updatedAt'>;

export interface TransferRepository {
  count(tenantId: string, tx?: Executor): Promise<number>;
  create(tenantId: string, data: NewTransfer, tx?: Executor): Promise<TransferRow>;
  findById(tenantId: string, id: string, tx?: Executor): Promise<TransferRow | undefined>;
  list(tenantId: string, q: TransferListQuery, offset: number, tx?: Executor): Promise<{ rows: TransferRow[]; total: number }>;
}

export class DrizzleTransferRepository implements TransferRepository {
  constructor(private readonly db: Database) {}

  async count(tenantId: string, tx: Executor = this.db) {
    const [row] = await tx.select({ n: sql<number>`count(*)::int` }).from(itemTransfers).where(eq(itemTransfers.tenantId, tenantId));
    return row?.n ?? 0;
  }

  async create(tenantId: string, data: NewTransfer, tx: Executor = this.db) {
    const [row] = await tx.insert(itemTransfers).values({ ...data, tenantId }).returning();
    return row!;
  }

  async list(tenantId: string, q: TransferListQuery, offset: number, tx: Executor = this.db) {
    const where = and(eq(itemTransfers.tenantId, tenantId), q.from ? gte(itemTransfers.date, q.from) : undefined, q.to ? lte(itemTransfers.date, q.to) : undefined);
    const [rows, [count]] = await Promise.all([
      tx.select().from(itemTransfers).where(where).orderBy(desc(itemTransfers.createdAt), desc(itemTransfers.id)).limit(q.limit).offset(offset),
      tx.select({ n: sql<number>`count(*)::int` }).from(itemTransfers).where(where),
    ]);
    return { rows, total: count?.n ?? 0 };
  }

  async findById(tenantId: string, id: string, tx: Executor = this.db) {
    const [row] = await tx.select().from(itemTransfers).where(and(eq(itemTransfers.tenantId, tenantId), eq(itemTransfers.id, id))).limit(1);
    return row;
  }
}
