import type { BankEntryDirection, BankEntryListQuery } from '@easypos/shared';
import { and, desc, eq, gte, lte, or, sql, type SQL } from 'drizzle-orm';
import type { Database } from '../../db/client';
import type { Executor } from '../../db/transaction';
import { likeContains } from '../../lib/like';
import { bankEntries } from './bank.schema';

export type BankEntryRow = typeof bankEntries.$inferSelect;
export type NewBankEntry = Omit<typeof bankEntries.$inferInsert, 'id' | 'tenantId' | 'createdAt' | 'updatedAt'>;
export type BankEntryFilter = Omit<BankEntryListQuery, 'page'> & { offset: number };

export interface BankEntryRepository {
  list(tenantId: string, direction: BankEntryDirection, filter: BankEntryFilter, tx?: Executor): Promise<{ rows: BankEntryRow[]; total: number }>;
  nextSeq(tenantId: string, direction: BankEntryDirection, tx?: Executor): Promise<number>;
  create(tenantId: string, data: NewBankEntry, tx?: Executor): Promise<BankEntryRow>;
}

export class DrizzleBankEntryRepository implements BankEntryRepository {
  constructor(private readonly db: Database) {}

  async list(tenantId: string, direction: BankEntryDirection, f: BankEntryFilter, tx: Executor = this.db) {
    const conditions: Array<SQL | undefined> = [eq(bankEntries.tenantId, tenantId), eq(bankEntries.direction, direction)];
    if (f.from) conditions.push(gte(bankEntries.date, f.from));
    if (f.to) conditions.push(lte(bankEntries.date, f.to));
    if (f.search) {
      const like = likeContains(f.search);
      conditions.push(or(sql`${bankEntries.bankName} ilike ${like}`, sql`${bankEntries.accountNo} ilike ${like}`, sql`${bankEntries.invoiceNo} ilike ${like}`));
    }
    const where = and(...conditions);
    const [rows, [count]] = await Promise.all([
      tx.select().from(bankEntries).where(where).orderBy(desc(bankEntries.seq)).limit(f.limit).offset(f.offset),
      tx.select({ n: sql<number>`count(*)::int` }).from(bankEntries).where(where),
    ]);
    return { rows, total: count?.n ?? 0 };
  }

  async nextSeq(tenantId: string, direction: BankEntryDirection, tx: Executor = this.db) {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`${tenantId}:bank-entry:${direction}`}))`);
    const [row] = await tx.select({ n: sql<number>`coalesce(max(${bankEntries.seq}), 0)::int` }).from(bankEntries).where(and(eq(bankEntries.tenantId, tenantId), eq(bankEntries.direction, direction)));
    return (row?.n ?? 0) + 1;
  }

  async create(tenantId: string, data: NewBankEntry, tx: Executor = this.db) {
    const [row] = await tx.insert(bankEntries).values({ ...data, tenantId }).returning();
    return row!;
  }
}
