import type { CardListQuery, ClientEntryKind, ClientListQuery } from '@easypos/shared';
import { and, asc, desc, eq, inArray, ne, or, sql, type SQL } from 'drizzle-orm';
import type { Database } from '../../db/client';
import type { Executor } from '../../db/transaction';
import { likeContains } from '../../lib/like';
import { clientEntries, clients, membershipCards, roads } from './client.schema';

export type ClientRow = typeof clients.$inferSelect;
export type RoadRow = typeof roads.$inferSelect;
export type CardRow = typeof membershipCards.$inferSelect;
export type CardListRow = CardRow & { clientName: string; clientMobile: string; clientCode: string };
export type NewClient = Omit<typeof clients.$inferInsert, 'id' | 'tenantId' | 'createdAt' | 'updatedAt'>;
export type NewCard = Omit<typeof membershipCards.$inferInsert, 'id' | 'tenantId' | 'createdAt' | 'updatedAt'>;
export interface NewEntry {
  clientId: string;
  date: string;
  kind: ClientEntryKind;
  ref: string;
  amount: number;
}

export type ClientFilter = Omit<ClientListQuery, 'page' | 'limit'> & { limit: number; offset: number };

export interface ClientRepository {
  list(tenantId: string, filter: ClientFilter, tx?: Executor): Promise<{ rows: ClientRow[]; total: number }>;
  findById(tenantId: string, id: string, tx?: Executor): Promise<ClientRow | undefined>;
  /** Holds the client's row until the transaction ends, so two sales cannot both pass the credit limit. */
  lock(tenantId: string, id: string, tx: Executor): Promise<ClientRow | undefined>;
  /** The next client number. Call inside a transaction: it is held until the transaction ends. */
  nextSeq(tenantId: string, tx?: Executor): Promise<number>;
  create(tenantId: string, data: NewClient, tx?: Executor): Promise<ClientRow>;
  counts(tenantId: string, tx?: Executor): Promise<{ customers: number; suppliers: number }>;
  /** The sum of the account lines of each client. */
  entryTotals(tenantId: string, clientIds: string[], tx?: Executor): Promise<Map<string, number>>;
  addEntries(tenantId: string, rows: NewEntry[], tx?: Executor): Promise<void>;
  listRoads(tenantId: string, tx?: Executor): Promise<RoadRow[]>;
  findRoad(tenantId: string, id: string, tx?: Executor): Promise<RoadRow | undefined>;
  findRoadByName(tenantId: string, name: string, tx?: Executor): Promise<RoadRow | undefined>;
  createRoad(tenantId: string, name: string, tx?: Executor): Promise<RoadRow>;
  renameRoad(tenantId: string, id: string, name: string, tx?: Executor): Promise<RoadRow | undefined>;
  removeRoad(tenantId: string, id: string, tx?: Executor): Promise<void>;
  countOnRoad(tenantId: string, roadId: string, tx?: Executor): Promise<number>;
  cardCount(tenantId: string, tx?: Executor): Promise<number>;
  listCards(tenantId: string, filter: Omit<CardListQuery, 'page'> & { offset: number }, tx?: Executor): Promise<{ rows: CardListRow[]; total: number }>;
  findCard(tenantId: string, cardNo: string, tx?: Executor): Promise<CardRow | undefined>;
  createCard(tenantId: string, data: NewCard, tx?: Executor): Promise<CardRow>;
}

export class DrizzleClientRepository implements ClientRepository {
  constructor(private readonly db: Database) {}

  async list(tenantId: string, f: ClientFilter, tx: Executor = this.db) {
    const conditions: Array<SQL | undefined> = [eq(clients.tenantId, tenantId)];
    if (f.search) {
      const like = likeContains(f.search);
      conditions.push(or(sql`${clients.name} ilike ${like}`, sql`${clients.mobile} ilike ${like}`, sql`${clients.address} ilike ${like}`, sql`${clients.code} ilike ${like}`));
    }
    if (f.kind) conditions.push(ne(clients.type, f.kind === 'customer' ? 'supplier' : 'customer'));
    if (f.district) conditions.push(eq(clients.district, f.district));
    if (f.thana) conditions.push(eq(clients.thana, f.thana));
    if (f.roadId) conditions.push(eq(clients.roadId, f.roadId));
    if (f.active) conditions.push(eq(clients.active, f.active === 'true'));

    const balance = sql`(${clients.openingBalance} + coalesce((select sum(e.amount) from client_entries e where e.tenant_id = ${clients.tenantId} and e.client_id = ${clients.id}), 0))`;
    if (f.sort === 'due') conditions.push(sql`${balance} > 0`);
    const where = and(...conditions);
    const order = f.sort === 'due' ? [desc(balance), asc(clients.name)] : [desc(clients.seq)];

    const [rows, [count]] = await Promise.all([
      tx.select().from(clients).where(where).orderBy(...order).limit(f.limit).offset(f.offset),
      tx.select({ n: sql<number>`count(*)::int` }).from(clients).where(where),
    ]);
    return { rows, total: count?.n ?? 0 };
  }

  async findById(tenantId: string, id: string, tx: Executor = this.db) {
    const [row] = await tx.select().from(clients).where(and(eq(clients.tenantId, tenantId), eq(clients.id, id))).limit(1);
    return row;
  }

  async lock(tenantId: string, id: string, tx: Executor) {
    const [row] = await tx.select().from(clients).where(and(eq(clients.tenantId, tenantId), eq(clients.id, id))).for('update');
    return row;
  }

  async nextSeq(tenantId: string, tx: Executor = this.db) {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`${tenantId}:client`}))`);
    const [row] = await tx.select({ n: sql<number>`coalesce(max(${clients.seq}), 0)::int` }).from(clients).where(eq(clients.tenantId, tenantId));
    return (row?.n ?? 0) + 1;
  }

  async create(tenantId: string, data: NewClient, tx: Executor = this.db) {
    const [row] = await tx.insert(clients).values({ ...data, tenantId }).returning();
    return row!;
  }

  async counts(tenantId: string, tx: Executor = this.db) {
    const [row] = await tx
      .select({
        customers: sql<number>`count(*) filter (where ${clients.type} <> 'supplier')::int`,
        suppliers: sql<number>`count(*) filter (where ${clients.type} <> 'customer')::int`,
      })
      .from(clients)
      .where(eq(clients.tenantId, tenantId));
    return { customers: row?.customers ?? 0, suppliers: row?.suppliers ?? 0 };
  }

  async entryTotals(tenantId: string, clientIds: string[], tx: Executor = this.db) {
    if (clientIds.length === 0) return new Map<string, number>();
    const rows = await tx
      .select({ clientId: clientEntries.clientId, total: sql<string>`sum(${clientEntries.amount})` })
      .from(clientEntries)
      .where(and(eq(clientEntries.tenantId, tenantId), inArray(clientEntries.clientId, clientIds)))
      .groupBy(clientEntries.clientId);
    return new Map(rows.map((r) => [r.clientId, Number(r.total)]));
  }

  async addEntries(tenantId: string, rows: NewEntry[], tx: Executor = this.db) {
    if (rows.length === 0) return;
    await tx.insert(clientEntries).values(rows.map((r) => ({ ...r, tenantId })));
  }

  listRoads(tenantId: string, tx: Executor = this.db) {
    return tx.select().from(roads).where(eq(roads.tenantId, tenantId)).orderBy(desc(roads.createdAt), desc(roads.id));
  }

  async findRoad(tenantId: string, id: string, tx: Executor = this.db) {
    const [row] = await tx.select().from(roads).where(and(eq(roads.tenantId, tenantId), eq(roads.id, id))).limit(1);
    return row;
  }

  async findRoadByName(tenantId: string, name: string, tx: Executor = this.db) {
    const [row] = await tx.select().from(roads).where(and(eq(roads.tenantId, tenantId), sql`lower(${roads.name}) = lower(${name})`)).limit(1);
    return row;
  }

  async createRoad(tenantId: string, name: string, tx: Executor = this.db) {
    const [row] = await tx.insert(roads).values({ name, tenantId }).returning();
    return row!;
  }

  async renameRoad(tenantId: string, id: string, name: string, tx: Executor = this.db) {
    const [row] = await tx.update(roads).set({ name }).where(and(eq(roads.tenantId, tenantId), eq(roads.id, id))).returning();
    return row;
  }

  async removeRoad(tenantId: string, id: string, tx: Executor = this.db) {
    await tx.delete(roads).where(and(eq(roads.tenantId, tenantId), eq(roads.id, id)));
  }

  async countOnRoad(tenantId: string, roadId: string, tx: Executor = this.db) {
    const [row] = await tx.select({ n: sql<number>`count(*)::int` }).from(clients).where(and(eq(clients.tenantId, tenantId), eq(clients.roadId, roadId)));
    return row?.n ?? 0;
  }

  async listCards(tenantId: string, f: Omit<CardListQuery, 'page'> & { offset: number }, tx: Executor = this.db) {
    const conditions: Array<SQL | undefined> = [eq(membershipCards.tenantId, tenantId)];
    if (f.search) {
      const like = likeContains(f.search);
      conditions.push(or(sql`${clients.name} ilike ${like}`, sql`${clients.mobile} ilike ${like}`, sql`${clients.code} ilike ${like}`, sql`${membershipCards.cardNo} ilike ${like}`));
    }
    const where = and(...conditions);
    const [rows, [count]] = await Promise.all([
      tx
        .select({ card: membershipCards, clientName: clients.name, clientMobile: clients.mobile, clientCode: clients.code })
        .from(membershipCards)
        .innerJoin(clients, and(eq(clients.tenantId, membershipCards.tenantId), eq(clients.id, membershipCards.clientId)))
        .where(where)
        .orderBy(desc(membershipCards.date), desc(membershipCards.createdAt))
        .limit(f.limit)
        .offset(f.offset),
      tx.select({ n: sql<number>`count(*)::int` }).from(membershipCards).innerJoin(clients, and(eq(clients.tenantId, membershipCards.tenantId), eq(clients.id, membershipCards.clientId))).where(where),
    ]);
    return { rows: rows.map((r) => ({ ...r.card, clientName: r.clientName, clientMobile: r.clientMobile, clientCode: r.clientCode })), total: count?.n ?? 0 };
  }

  async cardCount(tenantId: string, tx: Executor = this.db) {
    const [row] = await tx.select({ n: sql<number>`count(*)::int` }).from(membershipCards).where(eq(membershipCards.tenantId, tenantId));
    return row?.n ?? 0;
  }

  async findCard(tenantId: string, cardNo: string, tx: Executor = this.db) {
    const [row] = await tx.select().from(membershipCards).where(and(eq(membershipCards.tenantId, tenantId), sql`lower(${membershipCards.cardNo}) = lower(${cardNo})`)).limit(1);
    return row;
  }

  async createCard(tenantId: string, data: NewCard, tx: Executor = this.db) {
    const [row] = await tx.insert(membershipCards).values({ ...data, tenantId }).returning();
    return row!;
  }
}
