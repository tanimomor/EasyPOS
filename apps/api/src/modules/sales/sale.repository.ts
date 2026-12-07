import type { CategoryCountDto, SaleKind, SoldLineDto, SoldProductDto, TopCustomerDto } from '@easypos/shared';
import { and, desc, eq, gte, sql } from 'drizzle-orm';
import type { Database } from '../../db/client';
import { DrizzleDocumentRepository, type DocumentRepository } from '../../db/document-repository';
import type { Executor } from '../../db/transaction';
import { saleLines, sales } from './sale.schema';

export interface SaleRepository extends DocumentRepository<SaleKind> {
  /** Throws away a held sale. False when there is no such hold (any more). */
  removeHold(tenantId: string, id: string, tx?: Executor): Promise<boolean>;
  /** False when the sale was already delivered. */
  markDelivered(tenantId: string, id: string, tx?: Executor): Promise<boolean>;
  countPendingDeliveries(tenantId: string, tx?: Executor): Promise<number>;
  topProducts(tenantId: string, limit: number, tx?: Executor): Promise<SoldProductDto[]>;
  soldLines(tenantId: string, order: 'latest' | 'highest', limit: number, tx?: Executor): Promise<SoldLineDto[]>;
  topCustomers(tenantId: string, since: string, limit: number, tx?: Executor): Promise<TopCustomerDto[]>;
  soldByCategory(tenantId: string, since: string, tx?: Executor): Promise<CategoryCountDto[]>;
}

export class DrizzleSaleRepository extends DrizzleDocumentRepository<SaleKind> implements SaleRepository {
  constructor(db: Database) {
    super(db, sales, saleLines);
  }

  async removeHold(tenantId: string, id: string, tx: Executor = this.db) {
    const rows = await tx.delete(sales).where(and(eq(sales.tenantId, tenantId), eq(sales.id, id), eq(sales.status, 'Hold'))).returning({ id: sales.id });
    return rows.length > 0;
  }

  async markDelivered(tenantId: string, id: string, tx: Executor = this.db) {
    const rows = await tx.update(sales).set({ delivered: true }).where(and(eq(sales.tenantId, tenantId), eq(sales.id, id), eq(sales.delivered, false))).returning({ id: sales.id });
    return rows.length > 0;
  }

  async countPendingDeliveries(tenantId: string, tx: Executor = this.db) {
    const [row] = await tx.select({ n: sql<number>`count(*)::int` }).from(sales).where(and(this.completed(tenantId), eq(sales.delivered, false)));
    return row?.n ?? 0;
  }

  async topProducts(tenantId: string, limit: number, tx: Executor = this.db) {
    const qty = sql<number>`sum(${saleLines.qty})::int`;
    const rows = await tx
      .select({
        productId: saleLines.productId,
        name: sql<string>`max(${saleLines.name})`,
        price: sql<string>`max(${saleLines.price})`,
        qty,
        amount: sql<string>`sum(${saleLines.qty} * (${saleLines.price} - ${saleLines.discount}))`,
      })
      .from(saleLines)
      .innerJoin(sales, eq(sales.id, saleLines.documentId))
      .where(and(eq(saleLines.tenantId, tenantId), this.completed(tenantId)))
      .groupBy(saleLines.productId)
      .having(sql`sum(${saleLines.qty}) > 0`)
      .orderBy(desc(qty))
      .limit(limit);
    return rows.map((r) => ({ ...r, price: Number(r.price), amount: Number(r.amount) }));
  }

  async soldLines(tenantId: string, order: 'latest' | 'highest', limit: number, tx: Executor = this.db) {
    const amount = sql<string>`${saleLines.qty} * (${saleLines.price} - ${saleLines.discount})`;
    const rows = await tx
      .select({ key: saleLines.id, name: saleLines.name, qty: saleLines.qty, price: sql<string>`${saleLines.price} - ${saleLines.discount}`, amount })
      .from(saleLines)
      .innerJoin(sales, eq(sales.id, saleLines.documentId))
      .where(and(eq(saleLines.tenantId, tenantId), this.completed(tenantId)))
      .orderBy(...(order === 'latest' ? [desc(sales.date), desc(sales.seq)] : [desc(amount)]))
      .limit(limit);
    return rows.map((r) => ({ ...r, price: Number(r.price), amount: Number(r.amount) }));
  }

  async topCustomers(tenantId: string, since: string, limit: number, tx: Executor = this.db) {
    const amount = sql<string>`sum(${sales.net})`;
    const rows = await tx
      .select({ name: sales.clientName, place: sql<string>`max(${sales.address})`, invoices: sql<number>`count(*)::int`, amount })
      .from(sales)
      .where(and(this.completed(tenantId), gte(sales.date, since)))
      .groupBy(sales.clientId, sales.clientName)
      .orderBy(desc(sql`sum(${sales.net})`))
      .limit(limit);
    return rows.map((r) => ({ ...r, amount: Number(r.amount) }));
  }

  async soldByCategory(tenantId: string, since: string, tx: Executor = this.db) {
    const count = sql<number>`sum(${saleLines.qty})::int`;
    return tx
      .select({ name: saleLines.category, count })
      .from(saleLines)
      .innerJoin(sales, eq(sales.id, saleLines.documentId))
      .where(and(eq(saleLines.tenantId, tenantId), this.completed(tenantId), gte(sales.date, since), sql`${saleLines.category} <> ''`))
      .groupBy(saleLines.category)
      .having(sql`sum(${saleLines.qty}) > 0`)
      .orderBy(desc(count));
  }

  /** Sales that really happened: not orders, returns or holds. */
  private completed(tenantId: string) {
    return and(eq(sales.tenantId, tenantId), eq(sales.kind, 'sale'), sql`${sales.status} <> 'Hold'`)!;
  }
}
