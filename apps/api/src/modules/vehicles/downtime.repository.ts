import type { DowntimeListQuery } from '@easypos/shared';
import { and, desc, eq, gte, lte, sql, type SQL } from 'drizzle-orm';
import type { Database } from '../../db/client';
import type { Executor } from '../../db/transaction';
import { downtimes } from './vehicle.schema';

export type DowntimeRow = typeof downtimes.$inferSelect;
export type NewDowntime = Omit<typeof downtimes.$inferInsert, 'id' | 'tenantId' | 'createdAt' | 'updatedAt'>;
export type DowntimeChange = Partial<NewDowntime>;
export type DowntimeFilter = Omit<DowntimeListQuery, 'page' | 'limit'> & { limit: number; offset: number };

export interface DowntimeRepository {
  list(tenantId: string, filter: DowntimeFilter, tx?: Executor): Promise<{ rows: DowntimeRow[]; total: number }>;
  findById(tenantId: string, id: string, tx?: Executor): Promise<DowntimeRow | undefined>;
  create(tenantId: string, data: NewDowntime, tx?: Executor): Promise<DowntimeRow>;
  update(tenantId: string, id: string, data: DowntimeChange, tx?: Executor): Promise<DowntimeRow | undefined>;
  remove(tenantId: string, id: string, tx?: Executor): Promise<boolean>;
}

export class DrizzleDowntimeRepository implements DowntimeRepository {
  constructor(private readonly db: Database) {}

  async list(tenantId: string, f: DowntimeFilter, tx: Executor = this.db) {
    const conditions: Array<SQL | undefined> = [eq(downtimes.tenantId, tenantId)];
    if (f.from) conditions.push(gte(downtimes.from, f.from));
    if (f.to) conditions.push(lte(downtimes.from, f.to));
    const where = and(...conditions);
    const [rows, [count]] = await Promise.all([
      tx.select().from(downtimes).where(where).orderBy(desc(downtimes.from)).limit(f.limit).offset(f.offset),
      tx.select({ n: sql<number>`count(*)::int` }).from(downtimes).where(where),
    ]);
    return { rows, total: count?.n ?? 0 };
  }

  async findById(tenantId: string, id: string, tx: Executor = this.db) {
    const [row] = await tx.select().from(downtimes).where(and(eq(downtimes.tenantId, tenantId), eq(downtimes.id, id))).limit(1);
    return row;
  }

  async create(tenantId: string, data: NewDowntime, tx: Executor = this.db) {
    const [row] = await tx.insert(downtimes).values({ ...data, tenantId }).returning();
    return row!;
  }

  async update(tenantId: string, id: string, data: DowntimeChange, tx: Executor = this.db) {
    if (Object.keys(data).length === 0) return this.findById(tenantId, id, tx);
    const [row] = await tx.update(downtimes).set(data).where(and(eq(downtimes.tenantId, tenantId), eq(downtimes.id, id))).returning();
    return row;
  }

  async remove(tenantId: string, id: string, tx: Executor = this.db) {
    const rows = await tx.delete(downtimes).where(and(eq(downtimes.tenantId, tenantId), eq(downtimes.id, id))).returning({ id: downtimes.id });
    return rows.length > 0;
  }
}
