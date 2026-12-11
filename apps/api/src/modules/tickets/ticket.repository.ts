import type { TicketListQuery } from '@easypos/shared';
import { and, desc, eq, or, sql, type SQL } from 'drizzle-orm';
import type { Database } from '../../db/client';
import type { Executor } from '../../db/transaction';
import { likeContains } from '../../lib/like';
import { tickets } from './ticket.schema';

export type TicketRow = typeof tickets.$inferSelect;
export type NewTicket = Omit<typeof tickets.$inferInsert, 'id' | 'tenantId' | 'createdAt' | 'updatedAt'>;
export type TicketChange = Partial<Omit<NewTicket, 'seq' | 'ticketId' | 'entryBy'>>;
export type TicketFilter = Omit<TicketListQuery, 'page' | 'limit'> & { limit: number; offset: number };

export interface TicketRepository {
  list(tenantId: string, filter: TicketFilter, tx?: Executor): Promise<{ rows: TicketRow[]; total: number }>;
  findById(tenantId: string, id: string, tx?: Executor): Promise<TicketRow | undefined>;
  nextSeq(tenantId: string, tx?: Executor): Promise<number>;
  create(tenantId: string, data: NewTicket, tx?: Executor): Promise<TicketRow>;
  update(tenantId: string, id: string, data: TicketChange, tx?: Executor): Promise<TicketRow | undefined>;
}

export class DrizzleTicketRepository implements TicketRepository {
  constructor(private readonly db: Database) {}

  async list(tenantId: string, f: TicketFilter, tx: Executor = this.db) {
    const conditions: Array<SQL | undefined> = [eq(tickets.tenantId, tenantId)];
    if (f.search) {
      const like = likeContains(f.search);
      conditions.push(or(sql`${tickets.ticketId} ilike ${like}`, sql`${tickets.subject} ilike ${like}`, sql`${tickets.description} ilike ${like}`));
    }
    const where = and(...conditions);
    const [rows, [count]] = await Promise.all([
      tx.select().from(tickets).where(where).orderBy(desc(tickets.seq)).limit(f.limit).offset(f.offset),
      tx.select({ n: sql<number>`count(*)::int` }).from(tickets).where(where),
    ]);
    return { rows, total: count?.n ?? 0 };
  }

  async findById(tenantId: string, id: string, tx: Executor = this.db) {
    const [row] = await tx.select().from(tickets).where(and(eq(tickets.tenantId, tenantId), eq(tickets.id, id))).limit(1);
    return row;
  }

  async nextSeq(tenantId: string, tx: Executor = this.db) {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`${tenantId}:ticket`}))`);
    const [row] = await tx.select({ n: sql<number>`coalesce(max(${tickets.seq}), 0)::int` }).from(tickets).where(eq(tickets.tenantId, tenantId));
    return (row?.n ?? 0) + 1;
  }

  async create(tenantId: string, data: NewTicket, tx: Executor = this.db) {
    const [row] = await tx.insert(tickets).values({ ...data, tenantId }).returning();
    return row!;
  }

  async update(tenantId: string, id: string, data: TicketChange, tx: Executor = this.db) {
    if (Object.keys(data).length === 0) return this.findById(tenantId, id, tx);
    const [row] = await tx.update(tickets).set(data).where(and(eq(tickets.tenantId, tenantId), eq(tickets.id, id))).returning();
    return row;
  }
}
