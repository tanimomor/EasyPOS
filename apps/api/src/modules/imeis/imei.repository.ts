import { and, desc, eq, or, sql } from 'drizzle-orm';
import type { Database } from '../../db/client';
import type { Executor } from '../../db/transaction';
import { likeContains } from '../../lib/like';
import { imeis } from './imei.schema';

export type ImeiRow = typeof imeis.$inferSelect;
export type NewImei = Omit<typeof imeis.$inferInsert, 'id' | 'tenantId' | 'createdAt' | 'updatedAt'>;

export interface ImeiRepository {
  list(tenantId: string, text: string | undefined, limit: number, offset: number, tx?: Executor): Promise<{ rows: ImeiRow[]; total: number }>;
  findById(tenantId: string, id: string, tx?: Executor): Promise<ImeiRow | undefined>;
  findBySerial(tenantId: string, serial: string, tx?: Executor): Promise<ImeiRow | undefined>;
  create(tenantId: string, data: NewImei, tx?: Executor): Promise<ImeiRow>;
  setSerial(tenantId: string, id: string, serial: string, tx?: Executor): Promise<ImeiRow | undefined>;
}

export class DrizzleImeiRepository implements ImeiRepository {
  constructor(private readonly db: Database) {}

  async list(tenantId: string, text: string | undefined, limit: number, offset: number, tx: Executor = this.db) {
    const like = text ? likeContains(text) : undefined;
    const where = and(
      eq(imeis.tenantId, tenantId),
      like ? or(sql`${imeis.serial} ilike ${like}`, sql`${imeis.purchaseInvoice} ilike ${like}`, sql`${imeis.salesInvoice} ilike ${like}`) : undefined,
    );
    const [rows, [count]] = await Promise.all([
      tx.select().from(imeis).where(where).orderBy(desc(imeis.createdAt), desc(imeis.id)).limit(limit).offset(offset),
      tx.select({ n: sql<number>`count(*)::int` }).from(imeis).where(where),
    ]);
    return { rows, total: count?.n ?? 0 };
  }

  async findById(tenantId: string, id: string, tx: Executor = this.db) {
    const [row] = await tx.select().from(imeis).where(and(eq(imeis.tenantId, tenantId), eq(imeis.id, id))).limit(1);
    return row;
  }

  async findBySerial(tenantId: string, serial: string, tx: Executor = this.db) {
    const [row] = await tx.select().from(imeis).where(and(eq(imeis.tenantId, tenantId), eq(imeis.serial, serial))).limit(1);
    return row;
  }

  async create(tenantId: string, data: NewImei, tx: Executor = this.db) {
    const [row] = await tx.insert(imeis).values({ ...data, tenantId }).returning();
    return row!;
  }

  async setSerial(tenantId: string, id: string, serial: string, tx: Executor = this.db) {
    const [row] = await tx.update(imeis).set({ serial }).where(and(eq(imeis.tenantId, tenantId), eq(imeis.id, id))).returning();
    return row;
  }
}
