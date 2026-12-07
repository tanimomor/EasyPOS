import { desc, eq, sql } from 'drizzle-orm';
import type { Database } from '../../db/client';
import type { Executor } from '../../db/transaction';
import { discounts } from './discount.schema';

export type DiscountRow = typeof discounts.$inferSelect;
export type NewDiscount = Omit<typeof discounts.$inferInsert, 'id' | 'tenantId' | 'createdAt' | 'updatedAt'>;

export interface DiscountRepository {
  count(tenantId: string, tx?: Executor): Promise<number>;
  list(tenantId: string, limit: number, offset: number, tx?: Executor): Promise<{ rows: DiscountRow[]; total: number }>;
  create(tenantId: string, data: NewDiscount, tx?: Executor): Promise<DiscountRow>;
}

export class DrizzleDiscountRepository implements DiscountRepository {
  constructor(private readonly db: Database) {}

  async count(tenantId: string, tx: Executor = this.db) {
    const [row] = await tx.select({ n: sql<number>`count(*)::int` }).from(discounts).where(eq(discounts.tenantId, tenantId));
    return row?.n ?? 0;
  }

  async list(tenantId: string, limit: number, offset: number, tx: Executor = this.db) {
    const [rows, total] = await Promise.all([
      tx.select().from(discounts).where(eq(discounts.tenantId, tenantId)).orderBy(desc(discounts.createdAt), desc(discounts.id)).limit(limit).offset(offset),
      this.count(tenantId, tx),
    ]);
    return { rows, total };
  }

  async create(tenantId: string, data: NewDiscount, tx: Executor = this.db) {
    const [row] = await tx.insert(discounts).values({ ...data, tenantId }).returning();
    return row!;
  }
}
