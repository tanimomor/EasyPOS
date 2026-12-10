import type { GiftCardListQuery } from '@easypos/shared';
import { and, desc, eq, or, sql, type SQL } from 'drizzle-orm';
import type { Database } from '../../db/client';
import type { Executor } from '../../db/transaction';
import { likeContains } from '../../lib/like';
import { giftCards } from './promotion.schema';

export type GiftCardRow = typeof giftCards.$inferSelect;
export type NewGiftCard = Omit<typeof giftCards.$inferInsert, 'id' | 'tenantId' | 'createdAt' | 'updatedAt'>;
export type GiftCardChange = Partial<NewGiftCard>;
export type GiftCardFilter = Omit<GiftCardListQuery, 'page' | 'limit'> & { limit: number; offset: number };

export interface GiftCardRepository {
  list(tenantId: string, filter: GiftCardFilter, tx?: Executor): Promise<{ rows: GiftCardRow[]; total: number }>;
  findById(tenantId: string, id: string, tx?: Executor): Promise<GiftCardRow | undefined>;
  create(tenantId: string, data: NewGiftCard, tx?: Executor): Promise<GiftCardRow | undefined>;
  update(tenantId: string, id: string, data: GiftCardChange, tx?: Executor): Promise<GiftCardRow | undefined>;
}

export class DrizzleGiftCardRepository implements GiftCardRepository {
  constructor(private readonly db: Database) {}

  async list(tenantId: string, f: GiftCardFilter, tx: Executor = this.db) {
    const conditions: Array<SQL | undefined> = [eq(giftCards.tenantId, tenantId)];
    if (f.search) {
      const like = likeContains(f.search);
      conditions.push(or(sql`${giftCards.cardNo} ilike ${like}`, sql`${giftCards.customer} ilike ${like}`));
    }
    const where = and(...conditions);
    const [rows, [count]] = await Promise.all([
      tx.select().from(giftCards).where(where).orderBy(desc(giftCards.createdAt)).limit(f.limit).offset(f.offset),
      tx.select({ n: sql<number>`count(*)::int` }).from(giftCards).where(where),
    ]);
    return { rows, total: count?.n ?? 0 };
  }

  async findById(tenantId: string, id: string, tx: Executor = this.db) {
    const [row] = await tx.select().from(giftCards).where(and(eq(giftCards.tenantId, tenantId), eq(giftCards.id, id))).limit(1);
    return row;
  }

  async create(tenantId: string, data: NewGiftCard, tx: Executor = this.db) {
    const [row] = await tx.insert(giftCards).values({ ...data, tenantId }).onConflictDoNothing().returning();
    return row;
  }

  async update(tenantId: string, id: string, data: GiftCardChange, tx: Executor = this.db) {
    if (Object.keys(data).length === 0) return this.findById(tenantId, id, tx);
    const [row] = await tx.update(giftCards).set(data).where(and(eq(giftCards.tenantId, tenantId), eq(giftCards.id, id))).returning();
    return row;
  }
}
