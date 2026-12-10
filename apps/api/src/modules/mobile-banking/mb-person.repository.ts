import { and, desc, eq, sql } from 'drizzle-orm';
import type { Database } from '../../db/client';
import type { Executor } from '../../db/transaction';
import { mbPeople } from './mobile-banking.schema';

export type MbPersonRow = typeof mbPeople.$inferSelect;
export type NewMbPerson = Omit<typeof mbPeople.$inferInsert, 'id' | 'tenantId' | 'createdAt' | 'updatedAt'>;

export interface MbPersonRepository {
  list(tenantId: string, limit: number, offset: number, tx?: Executor): Promise<{ rows: MbPersonRow[]; total: number }>;
  findByName(tenantId: string, name: string, kind: string, tx?: Executor): Promise<MbPersonRow | undefined>;
  create(tenantId: string, data: NewMbPerson, tx?: Executor): Promise<MbPersonRow>;
  addToAmount(tenantId: string, id: string, delta: number, lastEntry: string, tx?: Executor): Promise<MbPersonRow>;
  remove(tenantId: string, id: string, tx?: Executor): Promise<boolean>;
}

export class DrizzleMbPersonRepository implements MbPersonRepository {
  constructor(private readonly db: Database) {}

  async list(tenantId: string, limit: number, offset: number, tx: Executor = this.db) {
    const where = eq(mbPeople.tenantId, tenantId);
    const [rows, [count]] = await Promise.all([
      tx.select().from(mbPeople).where(where).orderBy(desc(mbPeople.createdAt)).limit(limit).offset(offset),
      tx.select({ n: sql<number>`count(*)::int` }).from(mbPeople).where(where),
    ]);
    return { rows, total: count?.n ?? 0 };
  }

  async findByName(tenantId: string, name: string, kind: string, tx: Executor = this.db) {
    const [row] = await tx.select().from(mbPeople).where(and(eq(mbPeople.tenantId, tenantId), sql`lower(${mbPeople.name}) = lower(${name})`, eq(mbPeople.kind, kind as 'Receivable' | 'Payable'))).limit(1);
    return row;
  }

  async create(tenantId: string, data: NewMbPerson, tx: Executor = this.db) {
    const [row] = await tx.insert(mbPeople).values({ ...data, tenantId }).returning();
    return row!;
  }

  async addToAmount(tenantId: string, id: string, delta: number, lastEntry: string, tx: Executor = this.db) {
    const [row] = await tx.update(mbPeople).set({ amount: sql`${mbPeople.amount} + ${delta}`, lastEntry }).where(and(eq(mbPeople.tenantId, tenantId), eq(mbPeople.id, id))).returning();
    return row!;
  }

  async remove(tenantId: string, id: string, tx: Executor = this.db) {
    const rows = await tx.delete(mbPeople).where(and(eq(mbPeople.tenantId, tenantId), eq(mbPeople.id, id))).returning({ id: mbPeople.id });
    return rows.length > 0;
  }
}
