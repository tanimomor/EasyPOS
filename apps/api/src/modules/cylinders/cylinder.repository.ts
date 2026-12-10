import type { CylinderTestListQuery } from '@easypos/shared';
import { and, desc, eq, gte, lte, or, sql, type SQL } from 'drizzle-orm';
import type { Database } from '../../db/client';
import type { Executor } from '../../db/transaction';
import { likeContains } from '../../lib/like';
import { cylinderTests } from './cylinder.schema';

export type CylinderTestRow = typeof cylinderTests.$inferSelect;
export type NewCylinderTest = Omit<typeof cylinderTests.$inferInsert, 'id' | 'tenantId' | 'createdAt' | 'updatedAt'>;
export type CylinderTestFilter = Omit<CylinderTestListQuery, 'page' | 'limit'> & { limit: number; offset: number };

export interface CylinderTestRepository {
  list(tenantId: string, filter: CylinderTestFilter, tx?: Executor): Promise<{ rows: CylinderTestRow[]; total: number }>;
  nextSeq(tenantId: string, tx?: Executor): Promise<number>;
  create(tenantId: string, data: NewCylinderTest, tx?: Executor): Promise<CylinderTestRow>;
  remove(tenantId: string, id: string, tx?: Executor): Promise<boolean>;
}

export class DrizzleCylinderTestRepository implements CylinderTestRepository {
  constructor(private readonly db: Database) {}

  async list(tenantId: string, f: CylinderTestFilter, tx: Executor = this.db) {
    const conditions: Array<SQL | undefined> = [eq(cylinderTests.tenantId, tenantId)];
    if (f.from) conditions.push(gte(cylinderTests.date, f.from));
    if (f.to) conditions.push(lte(cylinderTests.date, f.to));
    if (f.search) {
      const like = likeContains(f.search);
      conditions.push(or(sql`${cylinderTests.cylinderNo} ilike ${like}`, sql`${cylinderTests.vehicleNo} ilike ${like}`, sql`${cylinderTests.cert} ilike ${like}`, sql`${cylinderTests.owner} ilike ${like}`));
    }
    const where = and(...conditions);
    const [rows, [count]] = await Promise.all([
      tx.select().from(cylinderTests).where(where).orderBy(desc(cylinderTests.seq)).limit(f.limit).offset(f.offset),
      tx.select({ n: sql<number>`count(*)::int` }).from(cylinderTests).where(where),
    ]);
    return { rows, total: count?.n ?? 0 };
  }

  async nextSeq(tenantId: string, tx: Executor = this.db) {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`${tenantId}:cylinder-test`}))`);
    const [row] = await tx.select({ n: sql<number>`coalesce(max(${cylinderTests.seq}), 0)::int` }).from(cylinderTests).where(eq(cylinderTests.tenantId, tenantId));
    return (row?.n ?? 0) + 1;
  }

  async create(tenantId: string, data: NewCylinderTest, tx: Executor = this.db) {
    const [row] = await tx.insert(cylinderTests).values({ ...data, tenantId }).returning();
    return row!;
  }

  async remove(tenantId: string, id: string, tx: Executor = this.db) {
    const rows = await tx.delete(cylinderTests).where(and(eq(cylinderTests.tenantId, tenantId), eq(cylinderTests.id, id))).returning({ id: cylinderTests.id });
    return rows.length > 0;
  }
}
