import type { CouponListQuery } from '@easypos/shared';
import { and, desc, eq, or, sql, type SQL } from 'drizzle-orm';
import type { Database } from '../../db/client';
import type { Executor } from '../../db/transaction';
import { likeContains } from '../../lib/like';
import { coupons } from './promotion.schema';

export type CouponRow = typeof coupons.$inferSelect;
export type NewCoupon = Omit<typeof coupons.$inferInsert, 'id' | 'tenantId' | 'createdAt' | 'updatedAt'>;
export type CouponChange = Partial<Omit<NewCoupon, 'used'>>;
export type CouponFilter = Omit<CouponListQuery, 'page' | 'limit'> & { limit: number; offset: number };

export interface CouponRepository {
  list(tenantId: string, filter: CouponFilter, tx?: Executor): Promise<{ rows: CouponRow[]; total: number }>;
  findById(tenantId: string, id: string, tx?: Executor): Promise<CouponRow | undefined>;
  create(tenantId: string, data: NewCoupon, tx?: Executor): Promise<CouponRow | undefined>;
  update(tenantId: string, id: string, data: CouponChange, tx?: Executor): Promise<CouponRow | undefined>;
}

export class DrizzleCouponRepository implements CouponRepository {
  constructor(private readonly db: Database) {}

  async list(tenantId: string, f: CouponFilter, tx: Executor = this.db) {
    const conditions: Array<SQL | undefined> = [eq(coupons.tenantId, tenantId)];
    if (f.search) {
      const like = likeContains(f.search);
      conditions.push(or(sql`${coupons.name} ilike ${like}`, sql`${coupons.code} ilike ${like}`, sql`${coupons.description} ilike ${like}`));
    }
    const where = and(...conditions);
    const [rows, [count]] = await Promise.all([
      tx.select().from(coupons).where(where).orderBy(desc(coupons.createdAt)).limit(f.limit).offset(f.offset),
      tx.select({ n: sql<number>`count(*)::int` }).from(coupons).where(where),
    ]);
    return { rows, total: count?.n ?? 0 };
  }

  async findById(tenantId: string, id: string, tx: Executor = this.db) {
    const [row] = await tx.select().from(coupons).where(and(eq(coupons.tenantId, tenantId), eq(coupons.id, id))).limit(1);
    return row;
  }

  async create(tenantId: string, data: NewCoupon, tx: Executor = this.db) {
    const [row] = await tx.insert(coupons).values({ ...data, tenantId }).onConflictDoNothing().returning();
    return row;
  }

  async update(tenantId: string, id: string, data: CouponChange, tx: Executor = this.db) {
    if (Object.keys(data).length === 0) return this.findById(tenantId, id, tx);
    const [row] = await tx.update(coupons).set(data).where(and(eq(coupons.tenantId, tenantId), eq(coupons.id, id))).returning();
    return row;
  }
}
