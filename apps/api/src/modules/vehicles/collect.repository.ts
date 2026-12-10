import type { CollectListQuery } from '@easypos/shared';
import { and, desc, eq, gte, lte, sql, type SQL } from 'drizzle-orm';
import type { Database } from '../../db/client';
import type { Executor } from '../../db/transaction';
import { collections } from './vehicle.schema';

export type CollectRow = typeof collections.$inferSelect;
export type NewCollect = Omit<typeof collections.$inferInsert, 'id' | 'tenantId' | 'createdAt' | 'updatedAt'>;
export type CollectChange = Partial<NewCollect>;
export type CollectFilter = Omit<CollectListQuery, 'page' | 'limit'> & { limit: number; offset: number };

export interface CollectRepository {
  list(tenantId: string, filter: CollectFilter, tx?: Executor): Promise<{ rows: CollectRow[]; total: number }>;
  findById(tenantId: string, id: string, tx?: Executor): Promise<CollectRow | undefined>;
  create(tenantId: string, data: NewCollect, tx?: Executor): Promise<CollectRow>;
  update(tenantId: string, id: string, data: CollectChange, tx?: Executor): Promise<CollectRow | undefined>;
}

export class DrizzleCollectRepository implements CollectRepository {
  constructor(private readonly db: Database) {}

  async list(tenantId: string, f: CollectFilter, tx: Executor = this.db) {
    const conditions: Array<SQL | undefined> = [eq(collections.tenantId, tenantId), f.vehicleId ? eq(collections.vehicleId, f.vehicleId) : undefined];
    if (f.from) conditions.push(gte(collections.date, f.from));
    if (f.to) conditions.push(lte(collections.date, f.to));
    const where = and(...conditions);
    const [rows, [count]] = await Promise.all([
      tx.select().from(collections).where(where).orderBy(desc(collections.date), desc(collections.createdAt)).limit(f.limit).offset(f.offset),
      tx.select({ n: sql<number>`count(*)::int` }).from(collections).where(where),
    ]);
    return { rows, total: count?.n ?? 0 };
  }

  async findById(tenantId: string, id: string, tx: Executor = this.db) {
    const [row] = await tx.select().from(collections).where(and(eq(collections.tenantId, tenantId), eq(collections.id, id))).limit(1);
    return row;
  }

  async create(tenantId: string, data: NewCollect, tx: Executor = this.db) {
    const [row] = await tx.insert(collections).values({ ...data, tenantId }).returning();
    return row!;
  }

  async update(tenantId: string, id: string, data: CollectChange, tx: Executor = this.db) {
    if (Object.keys(data).length === 0) return this.findById(tenantId, id, tx);
    const [row] = await tx.update(collections).set(data).where(and(eq(collections.tenantId, tenantId), eq(collections.id, id))).returning();
    return row;
  }
}
