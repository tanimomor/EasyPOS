import type { CheckEntryDirection, CheckEntryListQuery } from '@easypos/shared';
import { and, desc, eq, gte, lte, or, sql, type SQL } from 'drizzle-orm';
import type { Database } from '../../db/client';
import type { Executor } from '../../db/transaction';
import { likeContains } from '../../lib/like';
import { checkEntries } from './check.schema';

export type CheckEntryRow = typeof checkEntries.$inferSelect;
export type NewCheckEntry = Omit<typeof checkEntries.$inferInsert, 'id' | 'tenantId' | 'createdAt' | 'updatedAt'>;
export type CheckEntryChange = Partial<Omit<NewCheckEntry, 'direction' | 'seq' | 'voucher' | 'entryBy'>>;
export type CheckEntryFilter = Omit<CheckEntryListQuery, 'page'> & { offset: number };

export interface CheckEntryRepository {
  list(tenantId: string, direction: CheckEntryDirection, filter: CheckEntryFilter, tx?: Executor): Promise<{ rows: CheckEntryRow[]; total: number }>;
  findById(tenantId: string, id: string, tx?: Executor): Promise<CheckEntryRow | undefined>;
  nextSeq(tenantId: string, direction: CheckEntryDirection, tx?: Executor): Promise<number>;
  create(tenantId: string, data: NewCheckEntry, tx?: Executor): Promise<CheckEntryRow>;
  update(tenantId: string, id: string, data: CheckEntryChange, tx?: Executor): Promise<CheckEntryRow | undefined>;
}

export class DrizzleCheckEntryRepository implements CheckEntryRepository {
  constructor(private readonly db: Database) {}

  async list(tenantId: string, direction: CheckEntryDirection, f: CheckEntryFilter, tx: Executor = this.db) {
    const conditions: Array<SQL | undefined> = [eq(checkEntries.tenantId, tenantId), eq(checkEntries.direction, direction)];
    if (f.from) conditions.push(gte(checkEntries.date, f.from));
    if (f.to) conditions.push(lte(checkEntries.date, f.to));
    if (f.search) {
      const like = likeContains(f.search);
      conditions.push(or(sql`${checkEntries.voucher} ilike ${like}`, sql`${checkEntries.name} ilike ${like}`, sql`${checkEntries.checkNo} ilike ${like}`));
    }
    const where = and(...conditions);
    const [rows, [count]] = await Promise.all([
      tx.select().from(checkEntries).where(where).orderBy(desc(checkEntries.seq)).limit(f.limit).offset(f.offset),
      tx.select({ n: sql<number>`count(*)::int` }).from(checkEntries).where(where),
    ]);
    return { rows, total: count?.n ?? 0 };
  }

  async findById(tenantId: string, id: string, tx: Executor = this.db) {
    const [row] = await tx.select().from(checkEntries).where(and(eq(checkEntries.tenantId, tenantId), eq(checkEntries.id, id))).limit(1);
    return row;
  }

  async nextSeq(tenantId: string, direction: CheckEntryDirection, tx: Executor = this.db) {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`${tenantId}:check-entry:${direction}`}))`);
    const [row] = await tx.select({ n: sql<number>`coalesce(max(${checkEntries.seq}), 0)::int` }).from(checkEntries).where(and(eq(checkEntries.tenantId, tenantId), eq(checkEntries.direction, direction)));
    return (row?.n ?? 0) + 1;
  }

  async create(tenantId: string, data: NewCheckEntry, tx: Executor = this.db) {
    const [row] = await tx.insert(checkEntries).values({ ...data, tenantId }).returning();
    return row!;
  }

  async update(tenantId: string, id: string, data: CheckEntryChange, tx: Executor = this.db) {
    if (Object.keys(data).length === 0) return this.findById(tenantId, id, tx);
    const [row] = await tx.update(checkEntries).set(data).where(and(eq(checkEntries.tenantId, tenantId), eq(checkEntries.id, id))).returning();
    return row;
  }
}
