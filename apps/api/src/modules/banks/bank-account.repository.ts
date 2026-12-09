import type { BankListQuery } from '@easypos/shared';
import { and, desc, eq, inArray, sql } from 'drizzle-orm';
import type { Database } from '../../db/client';
import type { Executor } from '../../db/transaction';
import { bankAccounts, bankEntries } from './bank.schema';

export type BankAccountRow = typeof bankAccounts.$inferSelect;
export type NewBankAccount = Omit<typeof bankAccounts.$inferInsert, 'id' | 'tenantId' | 'createdAt' | 'updatedAt'>;
export type BankAccountChange = Partial<Omit<NewBankAccount, 'entryBy'>>;
export type BankAccountFilter = Omit<BankListQuery, 'page' | 'limit'> & { limit: number; offset: number };

export interface BankAccountRepository {
  list(tenantId: string, filter: BankAccountFilter, tx?: Executor): Promise<{ rows: BankAccountRow[]; total: number }>;
  findById(tenantId: string, id: string, tx?: Executor): Promise<BankAccountRow | undefined>;
  create(tenantId: string, data: NewBankAccount, tx?: Executor): Promise<BankAccountRow>;
  update(tenantId: string, id: string, data: BankAccountChange, tx?: Executor): Promise<BankAccountRow | undefined>;
  /** Sums of the entries of each bank, by direction, for the balance. */
  sums(tenantId: string, bankIds: string[], tx?: Executor): Promise<Map<string, Record<'receive' | 'payment' | 'charge', number>>>;
}

export class DrizzleBankAccountRepository implements BankAccountRepository {
  constructor(private readonly db: Database) {}

  async list(tenantId: string, f: BankAccountFilter, tx: Executor = this.db) {
    const where = and(eq(bankAccounts.tenantId, tenantId), f.active ? eq(bankAccounts.active, f.active === 'true') : undefined);
    const [rows, [count]] = await Promise.all([
      tx.select().from(bankAccounts).where(where).orderBy(desc(bankAccounts.createdAt)).limit(f.limit).offset(f.offset),
      tx.select({ n: sql<number>`count(*)::int` }).from(bankAccounts).where(where),
    ]);
    return { rows, total: count?.n ?? 0 };
  }

  async findById(tenantId: string, id: string, tx: Executor = this.db) {
    const [row] = await tx.select().from(bankAccounts).where(and(eq(bankAccounts.tenantId, tenantId), eq(bankAccounts.id, id))).limit(1);
    return row;
  }

  async create(tenantId: string, data: NewBankAccount, tx: Executor = this.db) {
    const [row] = await tx.insert(bankAccounts).values({ ...data, tenantId }).returning();
    return row!;
  }

  async update(tenantId: string, id: string, data: BankAccountChange, tx: Executor = this.db) {
    if (Object.keys(data).length === 0) return this.findById(tenantId, id, tx);
    const [row] = await tx.update(bankAccounts).set(data).where(and(eq(bankAccounts.tenantId, tenantId), eq(bankAccounts.id, id))).returning();
    return row;
  }

  async sums(tenantId: string, bankIds: string[], tx: Executor = this.db) {
    const out = new Map<string, Record<'receive' | 'payment' | 'charge', number>>();
    if (bankIds.length === 0) return out;
    const rows = await tx
      .select({ bankId: bankEntries.bankId, direction: bankEntries.direction, total: sql<number>`sum(${bankEntries.amount})::bigint` })
      .from(bankEntries)
      .where(and(eq(bankEntries.tenantId, tenantId), inArray(bankEntries.bankId, bankIds)))
      .groupBy(bankEntries.bankId, bankEntries.direction);
    for (const r of rows) {
      const entry = out.get(r.bankId) ?? { receive: 0, payment: 0, charge: 0 };
      entry[r.direction as 'receive' | 'payment' | 'charge'] = Number(r.total);
      out.set(r.bankId, entry);
    }
    return out;
  }
}
