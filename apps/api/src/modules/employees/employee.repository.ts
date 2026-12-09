import type { EmployeeListQuery } from '@easypos/shared';
import { and, desc, eq, or, sql, type SQL } from 'drizzle-orm';
import type { Database } from '../../db/client';
import type { Executor } from '../../db/transaction';
import { likeContains } from '../../lib/like';
import { employees } from './employee.schema';

export type EmployeeRow = typeof employees.$inferSelect;
export type NewEmployee = Omit<typeof employees.$inferInsert, 'id' | 'tenantId' | 'createdAt' | 'updatedAt'>;
export type EmployeeChange = Partial<Omit<NewEmployee, 'seq' | 'code' | 'entryBy'>>;
export type EmployeeFilter = Omit<EmployeeListQuery, 'page' | 'limit'> & { limit: number; offset: number };

export interface EmployeeRepository {
  list(tenantId: string, filter: EmployeeFilter, tx?: Executor): Promise<{ rows: EmployeeRow[]; total: number }>;
  findById(tenantId: string, id: string, tx?: Executor): Promise<EmployeeRow | undefined>;
  /** The next employee number. Call inside a transaction: it is held until the transaction ends. */
  nextSeq(tenantId: string, tx?: Executor): Promise<number>;
  create(tenantId: string, data: NewEmployee, tx?: Executor): Promise<EmployeeRow>;
  update(tenantId: string, id: string, data: EmployeeChange, tx?: Executor): Promise<EmployeeRow | undefined>;
}

export class DrizzleEmployeeRepository implements EmployeeRepository {
  constructor(private readonly db: Database) {}

  async list(tenantId: string, f: EmployeeFilter, tx: Executor = this.db) {
    const conditions: Array<SQL | undefined> = [eq(employees.tenantId, tenantId)];
    if (f.search) {
      const like = likeContains(f.search);
      conditions.push(or(sql`${employees.name} ilike ${like}`, sql`${employees.code} ilike ${like}`, sql`${employees.mobile} ilike ${like}`, sql`${employees.designation} ilike ${like}`));
    }
    if (f.active) conditions.push(eq(employees.active, f.active === 'true'));
    const where = and(...conditions);
    const [rows, [count]] = await Promise.all([
      tx.select().from(employees).where(where).orderBy(desc(employees.seq)).limit(f.limit).offset(f.offset),
      tx.select({ n: sql<number>`count(*)::int` }).from(employees).where(where),
    ]);
    return { rows, total: count?.n ?? 0 };
  }

  async findById(tenantId: string, id: string, tx: Executor = this.db) {
    const [row] = await tx.select().from(employees).where(and(eq(employees.tenantId, tenantId), eq(employees.id, id))).limit(1);
    return row;
  }

  async nextSeq(tenantId: string, tx: Executor = this.db) {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`${tenantId}:employee`}))`);
    const [row] = await tx.select({ n: sql<number>`coalesce(max(${employees.seq}), 0)::int` }).from(employees).where(eq(employees.tenantId, tenantId));
    return (row?.n ?? 0) + 1;
  }

  async create(tenantId: string, data: NewEmployee, tx: Executor = this.db) {
    const [row] = await tx.insert(employees).values({ ...data, tenantId }).returning();
    return row!;
  }

  async update(tenantId: string, id: string, data: EmployeeChange, tx: Executor = this.db) {
    if (Object.keys(data).length === 0) return this.findById(tenantId, id, tx);
    const [row] = await tx.update(employees).set(data).where(and(eq(employees.tenantId, tenantId), eq(employees.id, id))).returning();
    return row;
  }
}
