import type { PendingCheckListQuery } from '@easypos/shared';
import { and, desc, eq, gte, or, sql, type SQL } from 'drizzle-orm';
import type { Database } from '../../db/client';
import type { Executor } from '../../db/transaction';
import { likeContains } from '../../lib/like';
import { pendingChecks } from './check.schema';

export type PendingCheckRow = typeof pendingChecks.$inferSelect;
export type NewPendingCheck = Omit<typeof pendingChecks.$inferInsert, 'id' | 'tenantId' | 'createdAt' | 'updatedAt'>;
export type PendingCheckChange = Partial<Omit<NewPendingCheck, 'seq' | 'voucher' | 'entryBy'>>;
export type PendingCheckFilter = Omit<PendingCheckListQuery, 'page' | 'limit'> & { limit: number; offset: number };

export interface PendingCheckRepository {
  list(tenantId: string, filter: PendingCheckFilter, tx?: Executor): Promise<{ rows: PendingCheckRow[]; total: number }>;
  findById(tenantId: string, id: string, tx?: Executor): Promise<PendingCheckRow | undefined>;
  findByCheckNo(tenantId: string, type: 'Receive' | 'Send', checkNo: string, tx?: Executor): Promise<PendingCheckRow | undefined>;
  nextSeq(tenantId: string, tx?: Executor): Promise<number>;
  create(tenantId: string, data: NewPendingCheck, tx?: Executor): Promise<PendingCheckRow>;
  update(tenantId: string, id: string, data: PendingCheckChange, tx?: Executor): Promise<PendingCheckRow | undefined>;
  remove(tenantId: string, id: string, tx?: Executor): Promise<boolean>;
}

export class DrizzlePendingCheckRepository implements PendingCheckRepository {
  constructor(private readonly db: Database) {}

  async list(tenantId: string, f: PendingCheckFilter, tx: Executor = this.db) {
    const conditions: Array<SQL | undefined> = [eq(pendingChecks.tenantId, tenantId)];
    if (f.from) conditions.push(gte(pendingChecks.date, f.from));
    if (f.search) {
      const like = likeContains(f.search);
      conditions.push(or(sql`${pendingChecks.voucher} ilike ${like}`, sql`${pendingChecks.name} ilike ${like}`, sql`${pendingChecks.checkNo} ilike ${like}`));
    }
    const where = and(...conditions);
    const [rows, [count]] = await Promise.all([
      tx.select().from(pendingChecks).where(where).orderBy(desc(pendingChecks.seq)).limit(f.limit).offset(f.offset),
      tx.select({ n: sql<number>`count(*)::int` }).from(pendingChecks).where(where),
    ]);
    return { rows, total: count?.n ?? 0 };
  }

  async findById(tenantId: string, id: string, tx: Executor = this.db) {
    const [row] = await tx.select().from(pendingChecks).where(and(eq(pendingChecks.tenantId, tenantId), eq(pendingChecks.id, id))).limit(1);
    return row;
  }

  async findByCheckNo(tenantId: string, type: 'Receive' | 'Send', checkNo: string, tx: Executor = this.db) {
    const [row] = await tx.select().from(pendingChecks).where(and(eq(pendingChecks.tenantId, tenantId), eq(pendingChecks.type, type), eq(pendingChecks.checkNo, checkNo))).limit(1);
    return row;
  }

  async nextSeq(tenantId: string, tx: Executor = this.db) {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`${tenantId}:pending-check`}))`);
    const [row] = await tx.select({ n: sql<number>`coalesce(max(${pendingChecks.seq}), 0)::int` }).from(pendingChecks).where(eq(pendingChecks.tenantId, tenantId));
    return (row?.n ?? 0) + 1;
  }

  async create(tenantId: string, data: NewPendingCheck, tx: Executor = this.db) {
    const [row] = await tx.insert(pendingChecks).values({ ...data, tenantId }).returning();
    return row!;
  }

  async update(tenantId: string, id: string, data: PendingCheckChange, tx: Executor = this.db) {
    if (Object.keys(data).length === 0) return this.findById(tenantId, id, tx);
    const [row] = await tx.update(pendingChecks).set(data).where(and(eq(pendingChecks.tenantId, tenantId), eq(pendingChecks.id, id))).returning();
    return row;
  }

  async remove(tenantId: string, id: string, tx: Executor = this.db) {
    const rows = await tx.delete(pendingChecks).where(and(eq(pendingChecks.tenantId, tenantId), eq(pendingChecks.id, id))).returning({ id: pendingChecks.id });
    return rows.length > 0;
  }
}
