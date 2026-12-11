import type { TaskListQuery } from '@easypos/shared';
import { and, desc, eq, gte, lte, or, sql, type SQL } from 'drizzle-orm';
import type { Database } from '../../db/client';
import type { Executor } from '../../db/transaction';
import { likeContains } from '../../lib/like';
import { tasks } from './task.schema';

export type TaskRow = typeof tasks.$inferSelect;
export type NewTask = Omit<typeof tasks.$inferInsert, 'id' | 'tenantId' | 'createdAt' | 'updatedAt'>;
export type TaskChange = Partial<Omit<NewTask, 'seq' | 'taskNo' | 'entryBy'>>;
export type TaskFilter = Omit<TaskListQuery, 'page' | 'limit'> & { limit: number; offset: number };

export interface TaskRepository {
  list(tenantId: string, filter: TaskFilter, tx?: Executor): Promise<{ rows: TaskRow[]; total: number }>;
  findById(tenantId: string, id: string, tx?: Executor): Promise<TaskRow | undefined>;
  nextSeq(tenantId: string, tx?: Executor): Promise<number>;
  create(tenantId: string, data: NewTask, tx?: Executor): Promise<TaskRow>;
  update(tenantId: string, id: string, data: TaskChange, tx?: Executor): Promise<TaskRow | undefined>;
}

export class DrizzleTaskRepository implements TaskRepository {
  constructor(private readonly db: Database) {}

  async list(tenantId: string, f: TaskFilter, tx: Executor = this.db) {
    const conditions: Array<SQL | undefined> = [eq(tasks.tenantId, tenantId)];
    if (f.search) {
      const like = likeContains(f.search);
      conditions.push(or(sql`${tasks.taskNo} ilike ${like}`, sql`${tasks.title} ilike ${like}`));
    }
    if (f.from) conditions.push(gte(tasks.date, f.from));
    if (f.to) conditions.push(lte(tasks.date, f.to));
    const where = and(...conditions);
    const [rows, [count]] = await Promise.all([
      tx.select().from(tasks).where(where).orderBy(desc(tasks.date), desc(tasks.seq)).limit(f.limit).offset(f.offset),
      tx.select({ n: sql<number>`count(*)::int` }).from(tasks).where(where),
    ]);
    return { rows, total: count?.n ?? 0 };
  }

  async findById(tenantId: string, id: string, tx: Executor = this.db) {
    const [row] = await tx.select().from(tasks).where(and(eq(tasks.tenantId, tenantId), eq(tasks.id, id))).limit(1);
    return row;
  }

  async nextSeq(tenantId: string, tx: Executor = this.db) {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`${tenantId}:task`}))`);
    const [row] = await tx.select({ n: sql<number>`coalesce(max(${tasks.seq}), 0)::int` }).from(tasks).where(eq(tasks.tenantId, tenantId));
    return (row?.n ?? 0) + 1;
  }

  async create(tenantId: string, data: NewTask, tx: Executor = this.db) {
    const [row] = await tx.insert(tasks).values({ ...data, tenantId }).returning();
    return row!;
  }

  async update(tenantId: string, id: string, data: TaskChange, tx: Executor = this.db) {
    if (Object.keys(data).length === 0) return this.findById(tenantId, id, tx);
    const [row] = await tx.update(tasks).set(data).where(and(eq(tasks.tenantId, tenantId), eq(tasks.id, id))).returning();
    return row;
  }
}
