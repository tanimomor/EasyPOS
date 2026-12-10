import type { UtilityDocKind, UtilityDocListQuery } from '@easypos/shared';
import { and, desc, eq, gte, lte, or, sql, type SQL } from 'drizzle-orm';
import type { Database } from '../../db/client';
import type { Executor } from '../../db/transaction';
import { likeContains } from '../../lib/like';
import { utilityDocs } from './utility-doc.schema';

export type UtilityDocRow = typeof utilityDocs.$inferSelect;
export type NewUtilityDoc = Omit<typeof utilityDocs.$inferInsert, 'id' | 'tenantId' | 'createdAt' | 'updatedAt'>;
export type UtilityDocFilter = Omit<UtilityDocListQuery, 'page' | 'limit'> & { limit: number; offset: number };

export interface UtilityDocRepository {
  list(tenantId: string, kind: UtilityDocKind, filter: UtilityDocFilter, tx?: Executor): Promise<{ rows: UtilityDocRow[]; total: number }>;
  nextSeq(tenantId: string, kind: UtilityDocKind, tx?: Executor): Promise<number>;
  create(tenantId: string, data: NewUtilityDoc, tx?: Executor): Promise<UtilityDocRow>;
  remove(tenantId: string, kind: UtilityDocKind, id: string, tx?: Executor): Promise<boolean>;
}

export class DrizzleUtilityDocRepository implements UtilityDocRepository {
  constructor(private readonly db: Database) {}

  async list(tenantId: string, kind: UtilityDocKind, f: UtilityDocFilter, tx: Executor = this.db) {
    const conditions: Array<SQL | undefined> = [eq(utilityDocs.tenantId, tenantId), eq(utilityDocs.kind, kind)];
    if (f.from) conditions.push(gte(utilityDocs.date, f.from));
    if (f.to) conditions.push(lte(utilityDocs.date, f.to));
    if (f.search) {
      const like = likeContains(f.search);
      conditions.push(or(sql`${utilityDocs.invoice} ilike ${like}`, sql`${utilityDocs.clientName} ilike ${like}`, sql`${utilityDocs.fromBranch} ilike ${like}`, sql`${utilityDocs.toBranch} ilike ${like}`));
    }
    const where = and(...conditions);
    const [rows, [count]] = await Promise.all([
      tx.select().from(utilityDocs).where(where).orderBy(desc(utilityDocs.seq)).limit(f.limit).offset(f.offset),
      tx.select({ n: sql<number>`count(*)::int` }).from(utilityDocs).where(where),
    ]);
    return { rows, total: count?.n ?? 0 };
  }

  async nextSeq(tenantId: string, kind: UtilityDocKind, tx: Executor = this.db) {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`${tenantId}:utility-doc:${kind}`}))`);
    const [row] = await tx.select({ n: sql<number>`coalesce(max(${utilityDocs.seq}), 0)::int` }).from(utilityDocs).where(and(eq(utilityDocs.tenantId, tenantId), eq(utilityDocs.kind, kind)));
    return (row?.n ?? 0) + 1;
  }

  async create(tenantId: string, data: NewUtilityDoc, tx: Executor = this.db) {
    const [row] = await tx.insert(utilityDocs).values({ ...data, tenantId }).returning();
    return row!;
  }

  async remove(tenantId: string, kind: UtilityDocKind, id: string, tx: Executor = this.db) {
    const rows = await tx.delete(utilityDocs).where(and(eq(utilityDocs.tenantId, tenantId), eq(utilityDocs.kind, kind), eq(utilityDocs.id, id))).returning({ id: utilityDocs.id });
    return rows.length > 0;
  }
}
