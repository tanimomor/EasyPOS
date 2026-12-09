import type { AccountItemListQuery } from '@easypos/shared';
import { and, desc, eq, or, sql, type SQL } from 'drizzle-orm';
import type { Database } from '../../db/client';
import type { Executor } from '../../db/transaction';
import { likeContains } from '../../lib/like';
import { accountItems } from './account.schema';

export type AccountItemRow = typeof accountItems.$inferSelect;
export type NewAccountItem = Omit<typeof accountItems.$inferInsert, 'id' | 'tenantId' | 'createdAt' | 'updatedAt'>;
export type AccountItemChange = Partial<Omit<NewAccountItem, 'itemId'>>;
export type AccountItemFilter = Omit<AccountItemListQuery, 'page' | 'limit'> & { limit: number; offset: number };

export interface AccountItemRepository {
  list(tenantId: string, filter: AccountItemFilter, tx?: Executor): Promise<{ rows: AccountItemRow[]; total: number }>;
  findById(tenantId: string, id: string, tx?: Executor): Promise<AccountItemRow | undefined>;
  nextItemId(tenantId: string, tx?: Executor): Promise<number>;
  create(tenantId: string, data: NewAccountItem, tx?: Executor): Promise<AccountItemRow>;
  update(tenantId: string, id: string, data: AccountItemChange, tx?: Executor): Promise<AccountItemRow | undefined>;
  remove(tenantId: string, id: string, tx?: Executor): Promise<boolean>;
}

export class DrizzleAccountItemRepository implements AccountItemRepository {
  constructor(private readonly db: Database) {}

  async list(tenantId: string, f: AccountItemFilter, tx: Executor = this.db) {
    const conditions: Array<SQL | undefined> = [eq(accountItems.tenantId, tenantId), f.type ? eq(accountItems.type, f.type) : undefined];
    if (f.search) conditions.push(or(sql`${accountItems.name} ilike ${likeContains(f.search)}`));
    const where = and(...conditions);
    const [rows, [count]] = await Promise.all([
      tx.select().from(accountItems).where(where).orderBy(desc(accountItems.itemId)).limit(f.limit).offset(f.offset),
      tx.select({ n: sql<number>`count(*)::int` }).from(accountItems).where(where),
    ]);
    return { rows, total: count?.n ?? 0 };
  }

  async findById(tenantId: string, id: string, tx: Executor = this.db) {
    const [row] = await tx.select().from(accountItems).where(and(eq(accountItems.tenantId, tenantId), eq(accountItems.id, id))).limit(1);
    return row;
  }

  async nextItemId(tenantId: string, tx: Executor = this.db) {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`${tenantId}:account-item`}))`);
    const [row] = await tx.select({ n: sql<number>`coalesce(max(${accountItems.itemId}), 0)::int` }).from(accountItems).where(eq(accountItems.tenantId, tenantId));
    return (row?.n ?? 0) + 1;
  }

  async create(tenantId: string, data: NewAccountItem, tx: Executor = this.db) {
    const [row] = await tx.insert(accountItems).values({ ...data, tenantId }).returning();
    return row!;
  }

  async update(tenantId: string, id: string, data: AccountItemChange, tx: Executor = this.db) {
    if (Object.keys(data).length === 0) return this.findById(tenantId, id, tx);
    const [row] = await tx.update(accountItems).set(data).where(and(eq(accountItems.tenantId, tenantId), eq(accountItems.id, id))).returning();
    return row;
  }

  async remove(tenantId: string, id: string, tx: Executor = this.db) {
    const rows = await tx.delete(accountItems).where(and(eq(accountItems.tenantId, tenantId), eq(accountItems.id, id))).returning({ id: accountItems.id });
    return rows.length > 0;
  }
}
