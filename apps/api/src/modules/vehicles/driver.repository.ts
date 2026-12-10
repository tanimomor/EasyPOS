import type { DriverListQuery } from '@easypos/shared';
import { and, desc, eq, inArray, or, sql, type SQL } from 'drizzle-orm';
import type { Database } from '../../db/client';
import type { Executor } from '../../db/transaction';
import { likeContains } from '../../lib/like';
import { drivers } from './vehicle.schema';

export type DriverRow = typeof drivers.$inferSelect;
export type NewDriver = Omit<typeof drivers.$inferInsert, 'id' | 'tenantId' | 'createdAt' | 'updatedAt'>;
export type DriverChange = Partial<NewDriver>;
export type DriverFilter = Omit<DriverListQuery, 'page' | 'limit'> & { limit: number; offset: number };

export interface DriverRepository {
  list(tenantId: string, filter: DriverFilter, tx?: Executor): Promise<{ rows: DriverRow[]; total: number }>;
  findById(tenantId: string, id: string, tx?: Executor): Promise<DriverRow | undefined>;
  findByIds(tenantId: string, ids: string[], tx?: Executor): Promise<DriverRow[]>;
  create(tenantId: string, data: NewDriver, tx?: Executor): Promise<DriverRow>;
  update(tenantId: string, id: string, data: DriverChange, tx?: Executor): Promise<DriverRow | undefined>;
  remove(tenantId: string, id: string, tx?: Executor): Promise<boolean>;
}

export class DrizzleDriverRepository implements DriverRepository {
  constructor(private readonly db: Database) {}

  async list(tenantId: string, f: DriverFilter, tx: Executor = this.db) {
    const conditions: Array<SQL | undefined> = [eq(drivers.tenantId, tenantId)];
    if (f.search) {
      const like = likeContains(f.search);
      conditions.push(or(sql`${drivers.name} ilike ${like}`, sql`${drivers.mobile} ilike ${like}`));
    }
    const where = and(...conditions);
    const [rows, [count]] = await Promise.all([
      tx.select().from(drivers).where(where).orderBy(desc(drivers.createdAt)).limit(f.limit).offset(f.offset),
      tx.select({ n: sql<number>`count(*)::int` }).from(drivers).where(where),
    ]);
    return { rows, total: count?.n ?? 0 };
  }

  async findById(tenantId: string, id: string, tx: Executor = this.db) {
    const [row] = await tx.select().from(drivers).where(and(eq(drivers.tenantId, tenantId), eq(drivers.id, id))).limit(1);
    return row;
  }

  async findByIds(tenantId: string, ids: string[], tx: Executor = this.db) {
    if (ids.length === 0) return [];
    return tx.select().from(drivers).where(and(eq(drivers.tenantId, tenantId), inArray(drivers.id, ids)));
  }

  async create(tenantId: string, data: NewDriver, tx: Executor = this.db) {
    const [row] = await tx.insert(drivers).values({ ...data, tenantId }).returning();
    return row!;
  }

  async update(tenantId: string, id: string, data: DriverChange, tx: Executor = this.db) {
    if (Object.keys(data).length === 0) return this.findById(tenantId, id, tx);
    const [row] = await tx.update(drivers).set(data).where(and(eq(drivers.tenantId, tenantId), eq(drivers.id, id))).returning();
    return row;
  }

  async remove(tenantId: string, id: string, tx: Executor = this.db) {
    const rows = await tx.delete(drivers).where(and(eq(drivers.tenantId, tenantId), eq(drivers.id, id))).returning({ id: drivers.id });
    return rows.length > 0;
  }
}
