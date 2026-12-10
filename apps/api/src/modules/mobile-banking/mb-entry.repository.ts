import type { MbEntryListQuery } from '@easypos/shared';
import { and, desc, eq, gte, lte, or, sql, type SQL } from 'drizzle-orm';
import type { Database } from '../../db/client';
import type { Executor } from '../../db/transaction';
import { likeContains } from '../../lib/like';
import { mbEntries } from './mobile-banking.schema';

export type MbEntryRow = typeof mbEntries.$inferSelect;
export type NewMbEntry = Omit<typeof mbEntries.$inferInsert, 'id' | 'tenantId' | 'createdAt' | 'updatedAt'>;
export type MbEntryFilter = Omit<MbEntryListQuery, 'page' | 'limit'> & { limit: number; offset: number };

export interface MbEntryRepository {
  list(tenantId: string, filter: MbEntryFilter, tx?: Executor): Promise<{ rows: MbEntryRow[]; total: number }>;
  nextSeq(tenantId: string, tx?: Executor): Promise<number>;
  create(tenantId: string, data: NewMbEntry, tx?: Executor): Promise<MbEntryRow>;
  remove(tenantId: string, id: string, tx?: Executor): Promise<boolean>;
}

export class DrizzleMbEntryRepository implements MbEntryRepository {
  constructor(private readonly db: Database) {}

  async list(tenantId: string, f: MbEntryFilter, tx: Executor = this.db) {
    const conditions: Array<SQL | undefined> = [eq(mbEntries.tenantId, tenantId)];
    if (f.from) conditions.push(gte(mbEntries.at, f.from));
    if (f.to) conditions.push(lte(mbEntries.at, f.to));
    if (f.search) {
      const like = likeContains(f.search);
      conditions.push(or(sql`${mbEntries.service} ilike ${like}`, sql`${mbEntries.party} ilike ${like}`, sql`${mbEntries.refNo} ilike ${like}`, sql`${mbEntries.invoice} ilike ${like}`));
    }
    const where = and(...conditions);
    const [rows, [count]] = await Promise.all([
      tx.select().from(mbEntries).where(where).orderBy(desc(mbEntries.seq)).limit(f.limit).offset(f.offset),
      tx.select({ n: sql<number>`count(*)::int` }).from(mbEntries).where(where),
    ]);
    return { rows, total: count?.n ?? 0 };
  }

  async nextSeq(tenantId: string, tx: Executor = this.db) {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`${tenantId}:mb-entry`}))`);
    const [row] = await tx.select({ n: sql<number>`coalesce(max(${mbEntries.seq}), 0)::int` }).from(mbEntries).where(eq(mbEntries.tenantId, tenantId));
    return (row?.n ?? 0) + 1;
  }

  async create(tenantId: string, data: NewMbEntry, tx: Executor = this.db) {
    const [row] = await tx.insert(mbEntries).values({ ...data, tenantId }).returning();
    return row!;
  }

  async remove(tenantId: string, id: string, tx: Executor = this.db) {
    const rows = await tx.delete(mbEntries).where(and(eq(mbEntries.tenantId, tenantId), eq(mbEntries.id, id))).returning({ id: mbEntries.id });
    return rows.length > 0;
  }
}
