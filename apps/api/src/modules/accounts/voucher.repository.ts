import type { VoucherDirection, VoucherListQuery } from '@easypos/shared';
import { and, desc, eq, gte, lte, or, sql, type SQL } from 'drizzle-orm';
import type { Database } from '../../db/client';
import type { Executor } from '../../db/transaction';
import { likeContains } from '../../lib/like';
import { accountVouchers } from './account.schema';

export type VoucherRow = typeof accountVouchers.$inferSelect;
export type NewVoucher = Omit<typeof accountVouchers.$inferInsert, 'id' | 'tenantId' | 'createdAt' | 'updatedAt'>;
export type VoucherFilter = Omit<VoucherListQuery, 'page' | 'limit'> & { limit: number; offset: number };

export interface VoucherRepository {
  list(tenantId: string, direction: VoucherDirection, filter: VoucherFilter, tx?: Executor): Promise<{ rows: VoucherRow[]; total: number }>;
  nextSeq(tenantId: string, direction: VoucherDirection, tx?: Executor): Promise<number>;
  create(tenantId: string, data: NewVoucher, tx?: Executor): Promise<VoucherRow>;
  remove(tenantId: string, direction: VoucherDirection, id: string, tx?: Executor): Promise<boolean>;
}

export class DrizzleVoucherRepository implements VoucherRepository {
  constructor(private readonly db: Database) {}

  async list(tenantId: string, direction: VoucherDirection, f: VoucherFilter, tx: Executor = this.db) {
    const conditions: Array<SQL | undefined> = [eq(accountVouchers.tenantId, tenantId), eq(accountVouchers.direction, direction)];
    if (f.from) conditions.push(gte(accountVouchers.date, f.from));
    if (f.to) conditions.push(lte(accountVouchers.date, f.to));
    if (f.search) {
      const like = likeContains(f.search);
      conditions.push(or(sql`${accountVouchers.invoice} ilike ${like}`, sql`${accountVouchers.itemNames} ilike ${like}`));
    }
    const where = and(...conditions);
    const [rows, [count]] = await Promise.all([
      tx.select().from(accountVouchers).where(where).orderBy(desc(accountVouchers.seq)).limit(f.limit).offset(f.offset),
      tx.select({ n: sql<number>`count(*)::int` }).from(accountVouchers).where(where),
    ]);
    return { rows, total: count?.n ?? 0 };
  }

  async nextSeq(tenantId: string, direction: VoucherDirection, tx: Executor = this.db) {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`${tenantId}:voucher:${direction}`}))`);
    const [row] = await tx.select({ n: sql<number>`coalesce(max(${accountVouchers.seq}), 0)::int` }).from(accountVouchers).where(and(eq(accountVouchers.tenantId, tenantId), eq(accountVouchers.direction, direction)));
    return (row?.n ?? 0) + 1;
  }

  async create(tenantId: string, data: NewVoucher, tx: Executor = this.db) {
    const [row] = await tx.insert(accountVouchers).values({ ...data, tenantId }).returning();
    return row!;
  }

  async remove(tenantId: string, direction: VoucherDirection, id: string, tx: Executor = this.db) {
    const rows = await tx.delete(accountVouchers).where(and(eq(accountVouchers.tenantId, tenantId), eq(accountVouchers.direction, direction), eq(accountVouchers.id, id))).returning({ id: accountVouchers.id });
    return rows.length > 0;
  }
}
