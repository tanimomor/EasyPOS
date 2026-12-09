import type { ClientMoneyDirection, ClientMoneyListQuery } from '@easypos/shared';
import { and, desc, eq, gte, lte, or, sql, type SQL } from 'drizzle-orm';
import type { Database } from '../../db/client';
import type { Executor } from '../../db/transaction';
import { likeContains } from '../../lib/like';
import { clientMoney } from './client-money.schema';

export type ClientMoneyRow = typeof clientMoney.$inferSelect;
export type NewClientMoney = Omit<typeof clientMoney.$inferInsert, 'id' | 'tenantId' | 'createdAt' | 'updatedAt'>;
export type ClientMoneyFilter = Omit<ClientMoneyListQuery, 'page'> & { offset: number };

export interface ClientMoneyRepository {
  list(tenantId: string, direction: ClientMoneyDirection, filter: ClientMoneyFilter, tx?: Executor): Promise<{ rows: ClientMoneyRow[]; total: number }>;
  /** The next number of this direction. Call inside a transaction: it is held until the transaction ends. */
  nextSeq(tenantId: string, direction: ClientMoneyDirection, tx?: Executor): Promise<number>;
  create(tenantId: string, data: NewClientMoney, tx?: Executor): Promise<ClientMoneyRow>;
}

export class DrizzleClientMoneyRepository implements ClientMoneyRepository {
  constructor(private readonly db: Database) {}

  async list(tenantId: string, direction: ClientMoneyDirection, f: ClientMoneyFilter, tx: Executor = this.db) {
    const conditions: Array<SQL | undefined> = [eq(clientMoney.tenantId, tenantId), eq(clientMoney.direction, direction)];
    if (f.from) conditions.push(gte(clientMoney.date, f.from));
    if (f.to) conditions.push(lte(clientMoney.date, f.to));
    if (f.search) {
      const like = likeContains(f.search);
      conditions.push(or(sql`${clientMoney.clientName} ilike ${like}`, sql`${clientMoney.mobile} ilike ${like}`, sql`${clientMoney.invoiceNo} ilike ${like}`));
    }
    const where = and(...conditions);
    const [rows, [count]] = await Promise.all([
      tx.select().from(clientMoney).where(where).orderBy(desc(clientMoney.seq)).limit(f.limit).offset(f.offset),
      tx.select({ n: sql<number>`count(*)::int` }).from(clientMoney).where(where),
    ]);
    return { rows, total: count?.n ?? 0 };
  }

  async nextSeq(tenantId: string, direction: ClientMoneyDirection, tx: Executor = this.db) {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`${tenantId}:client-money:${direction}`}))`);
    const [row] = await tx.select({ n: sql<number>`coalesce(max(${clientMoney.seq}), 0)::int` }).from(clientMoney).where(and(eq(clientMoney.tenantId, tenantId), eq(clientMoney.direction, direction)));
    return (row?.n ?? 0) + 1;
  }

  async create(tenantId: string, data: NewClientMoney, tx: Executor = this.db) {
    const [row] = await tx.insert(clientMoney).values({ ...data, tenantId }).returning();
    return row!;
  }
}
