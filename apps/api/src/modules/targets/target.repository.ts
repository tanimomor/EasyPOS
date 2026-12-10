import type { TargetListQuery } from '@easypos/shared';
import { and, desc, eq, or, sql, type SQL } from 'drizzle-orm';
import type { Database } from '../../db/client';
import type { Executor } from '../../db/transaction';
import { likeContains } from '../../lib/like';
import { targets } from './target.schema';

export type TargetRow = typeof targets.$inferSelect;
export type NewTarget = Omit<typeof targets.$inferInsert, 'id' | 'tenantId' | 'createdAt' | 'updatedAt'>;
export type TargetChange = Partial<NewTarget>;
export type TargetFilter = Omit<TargetListQuery, 'page' | 'limit'> & { limit: number; offset: number };

export interface TargetRepository {
  list(tenantId: string, filter: TargetFilter, tx?: Executor): Promise<{ rows: TargetRow[]; total: number }>;
  findById(tenantId: string, id: string, tx?: Executor): Promise<TargetRow | undefined>;
  create(tenantId: string, data: NewTarget, tx?: Executor): Promise<TargetRow>;
  update(tenantId: string, id: string, data: TargetChange, tx?: Executor): Promise<TargetRow | undefined>;
}

export class DrizzleTargetRepository implements TargetRepository {
  constructor(private readonly db: Database) {}

  async list(tenantId: string, f: TargetFilter, tx: Executor = this.db) {
    const conditions: Array<SQL | undefined> = [eq(targets.tenantId, tenantId), f.type ? eq(targets.type, f.type) : undefined, f.period ? eq(targets.period, f.period) : undefined];
    if (f.search) {
      const like = likeContains(f.search);
      conditions.push(or(sql`${targets.reference} ilike ${like}`, sql`${targets.refCode} ilike ${like}`));
    }
    const where = and(...conditions);
    const [rows, [count]] = await Promise.all([
      tx.select().from(targets).where(where).orderBy(desc(targets.createdAt)).limit(f.limit).offset(f.offset),
      tx.select({ n: sql<number>`count(*)::int` }).from(targets).where(where),
    ]);
    return { rows, total: count?.n ?? 0 };
  }

  async findById(tenantId: string, id: string, tx: Executor = this.db) {
    const [row] = await tx.select().from(targets).where(and(eq(targets.tenantId, tenantId), eq(targets.id, id))).limit(1);
    return row;
  }

  async create(tenantId: string, data: NewTarget, tx: Executor = this.db) {
    const [row] = await tx.insert(targets).values({ ...data, tenantId }).returning();
    return row!;
  }

  async update(tenantId: string, id: string, data: TargetChange, tx: Executor = this.db) {
    if (Object.keys(data).length === 0) return this.findById(tenantId, id, tx);
    const [row] = await tx.update(targets).set(data).where(and(eq(targets.tenantId, tenantId), eq(targets.id, id))).returning();
    return row;
  }
}
