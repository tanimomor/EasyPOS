import type { ReminderListQuery } from '@easypos/shared';
import { and, desc, eq, gte, lte, or, sql, type SQL } from 'drizzle-orm';
import type { Database } from '../../db/client';
import type { Executor } from '../../db/transaction';
import { likeContains } from '../../lib/like';
import { reminders } from './reminder.schema';

export type ReminderRow = typeof reminders.$inferSelect;
export type NewReminder = Omit<typeof reminders.$inferInsert, 'id' | 'tenantId' | 'createdAt' | 'updatedAt'>;
export type ReminderChange = Partial<Omit<NewReminder, 'seq' | 'invoiceNo' | 'entryBy'>>;
export type ReminderFilter = Omit<ReminderListQuery, 'page' | 'limit'> & { limit: number; offset: number };

export interface ReminderRepository {
  list(tenantId: string, filter: ReminderFilter, tx?: Executor): Promise<{ rows: ReminderRow[]; total: number }>;
  findById(tenantId: string, id: string, tx?: Executor): Promise<ReminderRow | undefined>;
  nextSeq(tenantId: string, tx?: Executor): Promise<number>;
  create(tenantId: string, data: NewReminder, tx?: Executor): Promise<ReminderRow>;
  update(tenantId: string, id: string, data: ReminderChange, tx?: Executor): Promise<ReminderRow | undefined>;
}

export class DrizzleReminderRepository implements ReminderRepository {
  constructor(private readonly db: Database) {}

  async list(tenantId: string, f: ReminderFilter, tx: Executor = this.db) {
    const conditions: Array<SQL | undefined> = [eq(reminders.tenantId, tenantId)];
    if (f.search) {
      const like = likeContains(f.search);
      conditions.push(or(sql`${reminders.invoiceNo} ilike ${like}`, sql`${reminders.name} ilike ${like}`, sql`${reminders.remarks} ilike ${like}`));
    }
    if (f.from) conditions.push(gte(reminders.date, f.from));
    if (f.to) conditions.push(lte(reminders.date, f.to));
    const where = and(...conditions);
    const [rows, [count]] = await Promise.all([
      tx.select().from(reminders).where(where).orderBy(desc(reminders.date), desc(reminders.seq)).limit(f.limit).offset(f.offset),
      tx.select({ n: sql<number>`count(*)::int` }).from(reminders).where(where),
    ]);
    return { rows, total: count?.n ?? 0 };
  }

  async findById(tenantId: string, id: string, tx: Executor = this.db) {
    const [row] = await tx.select().from(reminders).where(and(eq(reminders.tenantId, tenantId), eq(reminders.id, id))).limit(1);
    return row;
  }

  async nextSeq(tenantId: string, tx: Executor = this.db) {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`${tenantId}:reminder`}))`);
    const [row] = await tx.select({ n: sql<number>`coalesce(max(${reminders.seq}), 0)::int` }).from(reminders).where(eq(reminders.tenantId, tenantId));
    return (row?.n ?? 0) + 1;
  }

  async create(tenantId: string, data: NewReminder, tx: Executor = this.db) {
    const [row] = await tx.insert(reminders).values({ ...data, tenantId }).returning();
    return row!;
  }

  async update(tenantId: string, id: string, data: ReminderChange, tx: Executor = this.db) {
    if (Object.keys(data).length === 0) return this.findById(tenantId, id, tx);
    const [row] = await tx.update(reminders).set(data).where(and(eq(reminders.tenantId, tenantId), eq(reminders.id, id))).returning();
    return row;
  }
}
