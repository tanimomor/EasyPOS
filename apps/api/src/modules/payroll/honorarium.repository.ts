import type { HonorariumListQuery } from '@easypos/shared';
import { and, desc, eq, or, sql, type SQL } from 'drizzle-orm';
import type { Database } from '../../db/client';
import type { Executor } from '../../db/transaction';
import { likeContains } from '../../lib/like';
import { honoraria } from './payroll.schema';

export type HonorariumRow = typeof honoraria.$inferSelect;
export type NewHonorarium = Omit<typeof honoraria.$inferInsert, 'id' | 'tenantId' | 'createdAt' | 'updatedAt'>;
export type HonorariumChange = Partial<Omit<NewHonorarium, 'seq' | 'invoice' | 'entryBy'>>;
export type HonorariumFilter = Omit<HonorariumListQuery, 'page' | 'limit'> & { limit: number; offset: number };

export interface HonorariumRepository {
  list(tenantId: string, filter: HonorariumFilter, tx?: Executor): Promise<{ rows: HonorariumRow[]; total: number }>;
  findById(tenantId: string, id: string, tx?: Executor): Promise<HonorariumRow | undefined>;
  nextSeq(tenantId: string, tx?: Executor): Promise<number>;
  create(tenantId: string, data: NewHonorarium, tx?: Executor): Promise<HonorariumRow>;
  update(tenantId: string, id: string, data: HonorariumChange, tx?: Executor): Promise<HonorariumRow | undefined>;
}

export class DrizzleHonorariumRepository implements HonorariumRepository {
  constructor(private readonly db: Database) {}

  async list(tenantId: string, f: HonorariumFilter, tx: Executor = this.db) {
    const conditions: Array<SQL | undefined> = [eq(honoraria.tenantId, tenantId)];
    if (f.search) {
      const like = likeContains(f.search);
      conditions.push(or(sql`${honoraria.employeeName} ilike ${like}`, sql`${honoraria.invoice} ilike ${like}`));
    }
    const where = and(...conditions);
    const [rows, [count]] = await Promise.all([
      tx.select().from(honoraria).where(where).orderBy(desc(honoraria.date), desc(honoraria.seq)).limit(f.limit).offset(f.offset),
      tx.select({ n: sql<number>`count(*)::int` }).from(honoraria).where(where),
    ]);
    return { rows, total: count?.n ?? 0 };
  }

  async findById(tenantId: string, id: string, tx: Executor = this.db) {
    const [row] = await tx.select().from(honoraria).where(and(eq(honoraria.tenantId, tenantId), eq(honoraria.id, id))).limit(1);
    return row;
  }

  async nextSeq(tenantId: string, tx: Executor = this.db) {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`${tenantId}:honorarium`}))`);
    const [row] = await tx.select({ n: sql<number>`coalesce(max(${honoraria.seq}), 0)::int` }).from(honoraria).where(eq(honoraria.tenantId, tenantId));
    return (row?.n ?? 0) + 1;
  }

  async create(tenantId: string, data: NewHonorarium, tx: Executor = this.db) {
    const [row] = await tx.insert(honoraria).values({ ...data, tenantId }).returning();
    return row!;
  }

  async update(tenantId: string, id: string, data: HonorariumChange, tx: Executor = this.db) {
    if (Object.keys(data).length === 0) return this.findById(tenantId, id, tx);
    const [row] = await tx.update(honoraria).set(data).where(and(eq(honoraria.tenantId, tenantId), eq(honoraria.id, id))).returning();
    return row;
  }
}
