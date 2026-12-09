import { and, asc, desc, eq, gte, inArray, lte, or, sql, type SQL } from 'drizzle-orm';
import type { PgColumn, PgTable } from 'drizzle-orm/pg-core';
import { likeContains } from '../lib/like';
import type { Database } from './client';
import type { documentColumns, documentLineColumns } from './document-columns';
import type { Executor } from './transaction';

/** The query code purchases and sales share. Their own repositories are built on it. */

type Built<T> = { [K in keyof T]: PgColumn };
export type DocumentTable = PgTable & Built<ReturnType<typeof documentColumns>> & { tenantId: PgColumn; kind: PgColumn; clientId: PgColumn };
export type LineTable = PgTable & Built<ReturnType<typeof documentLineColumns>> & { documentId: PgColumn; productId: PgColumn };

type Values<T extends Record<string, { _: { data: unknown; notNull: boolean } }>> = {
  [K in keyof T]: T[K]['_']['notNull'] extends true ? T[K]['_']['data'] : T[K]['_']['data'] | null;
};
type SharedColumns = Values<ReturnType<typeof documentColumns>>;
export type DocumentRow<K extends string = string> = SharedColumns & { tenantId: string; kind: K; clientId: string | null };
export type NewDocument<K extends string = string> = Omit<DocumentRow<K>, 'id' | 'tenantId' | 'createdAt' | 'updatedAt'>;
export type LineRow = Values<ReturnType<typeof documentLineColumns>> & { documentId: string; productId: string };
export type NewLine = Omit<LineRow, 'id' | 'tenantId' | 'documentId'>;

export interface DocumentFilter<K extends string = string> {
  kind: K;
  search?: string;
  from?: string;
  to?: string;
  status?: string;
  notStatus?: string;
  delivered?: boolean;
  limit: number;
  offset: number;
}

export interface DocumentRepository<K extends string = string> {
  list(tenantId: string, filter: DocumentFilter<K>, tx?: Executor): Promise<{ rows: DocumentRow<K>[]; total: number }>;
  findById(tenantId: string, id: string, tx?: Executor): Promise<DocumentRow<K> | undefined>;
  linesOf(tenantId: string, documentIds: string[], tx?: Executor): Promise<LineRow[]>;
  /** The next number of this kind. Inside a transaction it is held until the end, so two counters never get the same one. */
  nextSeq(tenantId: string, kind: K, tx?: Executor): Promise<number>;
  create(tenantId: string, data: NewDocument<K>, lines: NewLine[], tx: Executor): Promise<DocumentRow<K>>;
  /** Writes new header values and rows over a document, only while its status is still `status`. False when it is not. */
  replace(tenantId: string, id: string, status: string, data: Partial<NewDocument<K>>, lines: NewLine[], tx: Executor): Promise<boolean>;
  /** Changes the status only if it is still `from`. False when it was not. */
  moveStatus(tenantId: string, id: string, from: string, to: string, tx?: Executor): Promise<boolean>;
  totalsByDay(tenantId: string, kinds: K[], tx?: Executor): Promise<Array<{ date: string; kind: K; count: number; net: number }>>;
  totalsByHour(tenantId: string, kind: K, date: string, tx?: Executor): Promise<Array<{ hour: number; net: number }>>;
}

export class DrizzleDocumentRepository<K extends string> implements DocumentRepository<K> {
  constructor(
    protected readonly db: Database,
    protected readonly documents: DocumentTable,
    protected readonly lines: LineTable,
  ) {}

  async list(tenantId: string, f: DocumentFilter<K>, tx: Executor = this.db) {
    const t = this.documents;
    const conditions: Array<SQL | undefined> = [eq(t.tenantId, tenantId), eq(t.kind, f.kind)];
    if (f.search) {
      const like = likeContains(f.search);
      conditions.push(or(sql`${t.invoiceNo} ilike ${like}`, sql`${t.clientName} ilike ${like}`, sql`${t.mobile} ilike ${like}`, sql`${t.address} ilike ${like}`));
    }
    if (f.from) conditions.push(gte(t.date, f.from));
    if (f.to) conditions.push(lte(t.date, f.to));
    if (f.status) conditions.push(eq(t.status, f.status));
    if (f.notStatus) conditions.push(sql`${t.status} <> ${f.notStatus}`);
    if (f.delivered !== undefined) conditions.push(eq(t.delivered, f.delivered));
    const where = and(...conditions);
    const [rows, [count]] = await Promise.all([
      tx.select().from(t).where(where).orderBy(desc(t.date), desc(t.seq)).limit(f.limit).offset(f.offset),
      tx.select({ n: sql<number>`count(*)::int` }).from(t).where(where),
    ]);
    return { rows: rows as DocumentRow<K>[], total: count?.n ?? 0 };
  }

  async findById(tenantId: string, id: string, tx: Executor = this.db) {
    const [row] = await tx.select().from(this.documents).where(and(eq(this.documents.tenantId, tenantId), eq(this.documents.id, id))).limit(1);
    return row as DocumentRow<K> | undefined;
  }

  async linesOf(tenantId: string, documentIds: string[], tx: Executor = this.db) {
    if (documentIds.length === 0) return [];
    const l = this.lines;
    const rows = await tx.select().from(l).where(and(eq(l.tenantId, tenantId), inArray(l.documentId, documentIds))).orderBy(asc(l.position));
    return rows as LineRow[];
  }

  async nextSeq(tenantId: string, kind: K, tx: Executor = this.db) {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`${tenantId}:${kind}`}))`);
    const t = this.documents;
    const [row] = await tx.select({ n: sql<number>`coalesce(max(${t.seq}), 0)::int` }).from(t).where(and(eq(t.tenantId, tenantId), eq(t.kind, kind)));
    return (row?.n ?? 0) + 1;
  }

  async create(tenantId: string, data: NewDocument<K>, lines: NewLine[], tx: Executor) {
    const [row] = await tx.insert(this.documents).values({ ...data, tenantId }).returning();
    const doc = row as DocumentRow<K>;
    await tx.insert(this.lines).values(lines.map((l) => ({ ...l, tenantId, documentId: doc.id })));
    return doc;
  }

  async replace(tenantId: string, id: string, status: string, data: Partial<NewDocument<K>>, lines: NewLine[], tx: Executor) {
    const t = this.documents;
    const rows = await tx.update(t).set(data).where(and(eq(t.tenantId, tenantId), eq(t.id, id), eq(t.status, status))).returning();
    if (rows.length === 0) return false;
    await tx.delete(this.lines).where(and(eq(this.lines.tenantId, tenantId), eq(this.lines.documentId, id)));
    await tx.insert(this.lines).values(lines.map((l) => ({ ...l, tenantId, documentId: id })));
    return true;
  }

  async moveStatus(tenantId: string, id: string, from: string, to: string, tx: Executor = this.db) {
    const t = this.documents;
    const rows = await tx.update(t).set({ status: to }).where(and(eq(t.tenantId, tenantId), eq(t.id, id), eq(t.status, from))).returning();
    return rows.length > 0;
  }

  async totalsByDay(tenantId: string, kinds: K[], tx: Executor = this.db) {
    const t = this.documents;
    const rows = await tx
      .select({ date: sql<string>`${t.date}`, kind: sql<string>`${t.kind}`, count: sql<number>`count(*)::int`, net: sql<string>`sum(${t.net})` })
      .from(t)
      .where(and(eq(t.tenantId, tenantId), inArray(t.kind, kinds), sql`${t.status} <> 'Hold'`))
      .groupBy(t.date, t.kind)
      .orderBy(t.date);
    return rows.map((r) => ({ date: r.date, kind: r.kind as K, count: r.count, net: Number(r.net) }));
  }

  async totalsByHour(tenantId: string, kind: K, date: string, tx: Executor = this.db) {
    const t = this.documents;
    const hour = sql<number>`substring(${t.time} from 1 for 2)::int`;
    const rows = await tx
      .select({ hour, net: sql<string>`sum(${t.net})` })
      .from(t)
      .where(and(eq(t.tenantId, tenantId), eq(t.kind, kind), eq(t.date, date), sql`${t.status} <> 'Hold'`))
      .groupBy(hour);
    return rows.map((r) => ({ hour: r.hour, net: Number(r.net) }));
  }
}
