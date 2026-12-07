import type { StockReason } from '@easypos/shared';
import { and, eq, inArray, sql } from 'drizzle-orm';
import type { Database } from '../../db/client';
import type { Executor } from '../../db/transaction';
import { stockMovements } from './stock.schema';

export interface NewMovement {
  productId: string;
  quantity: number;
  reason: StockReason;
  ref: string;
}

export interface StockRepository {
  add(tenantId: string, rows: NewMovement[], tx?: Executor): Promise<void>;
  balances(tenantId: string, productIds: string[], tx?: Executor): Promise<Map<string, number>>;
}

export class DrizzleStockRepository implements StockRepository {
  constructor(private readonly db: Database) {}

  async add(tenantId: string, rows: NewMovement[], tx: Executor = this.db) {
    if (rows.length === 0) return;
    await tx.insert(stockMovements).values(rows.map((r) => ({ ...r, tenantId })));
  }

  async balances(tenantId: string, productIds: string[], tx: Executor = this.db) {
    if (productIds.length === 0) return new Map<string, number>();
    const rows = await tx
      .select({ productId: stockMovements.productId, qty: sql<number>`coalesce(sum(${stockMovements.quantity}), 0)::int` })
      .from(stockMovements)
      .where(and(eq(stockMovements.tenantId, tenantId), inArray(stockMovements.productId, productIds)))
      .groupBy(stockMovements.productId);
    return new Map(rows.map((r) => [r.productId, r.qty]));
  }
}
