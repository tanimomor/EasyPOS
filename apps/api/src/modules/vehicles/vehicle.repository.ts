import type { VehicleListQuery } from '@easypos/shared';
import { and, desc, eq, inArray, or, sql, type SQL } from 'drizzle-orm';
import type { Database } from '../../db/client';
import type { Executor } from '../../db/transaction';
import { likeContains } from '../../lib/like';
import { vehicles } from './vehicle.schema';

export type VehicleRow = typeof vehicles.$inferSelect;
export type NewVehicle = Omit<typeof vehicles.$inferInsert, 'id' | 'tenantId' | 'createdAt' | 'updatedAt'>;
export type VehicleChange = Partial<NewVehicle>;
export type VehicleFilter = Omit<VehicleListQuery, 'page' | 'limit'> & { limit: number; offset: number };

export interface VehicleRepository {
  list(tenantId: string, filter: VehicleFilter, tx?: Executor): Promise<{ rows: VehicleRow[]; total: number }>;
  findById(tenantId: string, id: string, tx?: Executor): Promise<VehicleRow | undefined>;
  findByIds(tenantId: string, ids: string[], tx?: Executor): Promise<VehicleRow[]>;
  create(tenantId: string, data: NewVehicle, tx?: Executor): Promise<VehicleRow>;
  update(tenantId: string, id: string, data: VehicleChange, tx?: Executor): Promise<VehicleRow | undefined>;
  remove(tenantId: string, id: string, tx?: Executor): Promise<boolean>;
}

export class DrizzleVehicleRepository implements VehicleRepository {
  constructor(private readonly db: Database) {}

  async list(tenantId: string, f: VehicleFilter, tx: Executor = this.db) {
    const conditions: Array<SQL | undefined> = [eq(vehicles.tenantId, tenantId)];
    if (f.search) {
      const like = likeContains(f.search);
      conditions.push(or(sql`${vehicles.number} ilike ${like}`, sql`${vehicles.model} ilike ${like}`));
    }
    const where = and(...conditions);
    const [rows, [count]] = await Promise.all([
      tx.select().from(vehicles).where(where).orderBy(desc(vehicles.createdAt)).limit(f.limit).offset(f.offset),
      tx.select({ n: sql<number>`count(*)::int` }).from(vehicles).where(where),
    ]);
    return { rows, total: count?.n ?? 0 };
  }

  async findById(tenantId: string, id: string, tx: Executor = this.db) {
    const [row] = await tx.select().from(vehicles).where(and(eq(vehicles.tenantId, tenantId), eq(vehicles.id, id))).limit(1);
    return row;
  }

  async findByIds(tenantId: string, ids: string[], tx: Executor = this.db) {
    if (ids.length === 0) return [];
    return tx.select().from(vehicles).where(and(eq(vehicles.tenantId, tenantId), inArray(vehicles.id, ids)));
  }

  async create(tenantId: string, data: NewVehicle, tx: Executor = this.db) {
    const [row] = await tx.insert(vehicles).values({ ...data, tenantId }).returning();
    return row!;
  }

  async update(tenantId: string, id: string, data: VehicleChange, tx: Executor = this.db) {
    if (Object.keys(data).length === 0) return this.findById(tenantId, id, tx);
    const [row] = await tx.update(vehicles).set(data).where(and(eq(vehicles.tenantId, tenantId), eq(vehicles.id, id))).returning();
    return row;
  }

  async remove(tenantId: string, id: string, tx: Executor = this.db) {
    const rows = await tx.delete(vehicles).where(and(eq(vehicles.tenantId, tenantId), eq(vehicles.id, id))).returning({ id: vehicles.id });
    return rows.length > 0;
  }
}
