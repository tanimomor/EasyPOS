import type { ItemWiseDirection, ItemWiseListQuery } from '@easypos/shared';
import { and, desc, eq, gte, lte, or, sql, type SQL } from 'drizzle-orm';
import type { Database } from '../../db/client';
import type { Executor } from '../../db/transaction';
import { likeContains } from '../../lib/like';
import { itemWiseEntries } from './account.schema';

export type ItemWiseRow = typeof itemWiseEntries.$inferSelect;
export type NewItemWise = Omit<typeof itemWiseEntries.$inferInsert, 'id' | 'tenantId' | 'createdAt' | 'updatedAt'>;
export type ItemWiseFilter = Omit<ItemWiseListQuery, 'page' | 'limit'> & { limit: number; offset: number };

export interface ItemWiseRepository {
  list(tenantId: string, direction: ItemWiseDirection, filter: ItemWiseFilter, tx?: Executor): Promise<{ rows: ItemWiseRow[]; total: number }>;
  nextSeq(tenantId: string, direction: ItemWiseDirection, tx?: Executor): Promise<number>;
  create(tenantId: string, data: NewItemWise, tx?: Executor): Promise<ItemWiseRow>;
  remove(tenantId: string, direction: ItemWiseDirection, id: string, tx?: Executor): Promise<boolean>;
}

export class DrizzleItemWiseRepository implements ItemWiseRepository {
  constructor(private readonly db: Database) {}

  async list(tenantId: string, direction: ItemWiseDirection, f: ItemWiseFilter, tx: Executor = this.db) {
    const conditions: Array<SQL | undefined> = [eq(itemWiseEntries.tenantId, tenantId), eq(itemWiseEntries.direction, direction)];
    if (f.from) conditions.push(gte(itemWiseEntries.date, f.from));
    if (f.to) conditions.push(lte(itemWiseEntries.date, f.to));
    if (f.search) {
      const like = likeContains(f.search);
      conditions.push(or(sql`${itemWiseEntries.clientName} ilike ${like}`, sql`${itemWiseEntries.invoice} ilike ${like}`, sql`${itemWiseEntries.itemName} ilike ${like}`));
    }
    const where = and(...conditions);
    const [rows, [count]] = await Promise.all([
      tx.select().from(itemWiseEntries).where(where).orderBy(desc(itemWiseEntries.seq)).limit(f.limit).offset(f.offset),
      tx.select({ n: sql<number>`count(*)::int` }).from(itemWiseEntries).where(where),
    ]);
    return { rows, total: count?.n ?? 0 };
  }

  async nextSeq(tenantId: string, direction: ItemWiseDirection, tx: Executor = this.db) {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`${tenantId}:item-wise:${direction}`}))`);
    const [row] = await tx.select({ n: sql<number>`coalesce(max(${itemWiseEntries.seq}), 0)::int` }).from(itemWiseEntries).where(and(eq(itemWiseEntries.tenantId, tenantId), eq(itemWiseEntries.direction, direction)));
    return (row?.n ?? 0) + 1;
  }

  async create(tenantId: string, data: NewItemWise, tx: Executor = this.db) {
    const [row] = await tx.insert(itemWiseEntries).values({ ...data, tenantId }).returning();
    return row!;
  }

  async remove(tenantId: string, direction: ItemWiseDirection, id: string, tx: Executor = this.db) {
    const rows = await tx.delete(itemWiseEntries).where(and(eq(itemWiseEntries.tenantId, tenantId), eq(itemWiseEntries.direction, direction), eq(itemWiseEntries.id, id))).returning({ id: itemWiseEntries.id });
    return rows.length > 0;
  }
}
