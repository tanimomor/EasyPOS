import type { ItemGroupKind } from '@easypos/shared';
import { and, desc, eq, inArray, isNull, sql } from 'drizzle-orm';
import type { Database } from '../../db/client';
import type { Executor } from '../../db/transaction';
import { likeContains } from '../../lib/like';
import { itemGroups } from './item-group.schema';

export type ItemGroupRow = typeof itemGroups.$inferSelect;

export interface ItemGroupRepository {
  list(tenantId: string, kind?: ItemGroupKind, tx?: Executor): Promise<ItemGroupRow[]>;
  findById(tenantId: string, id: string, tx?: Executor): Promise<ItemGroupRow | undefined>;
  findByName(tenantId: string, kind: ItemGroupKind, name: string, parentId: string | null, tx?: Executor): Promise<ItemGroupRow | undefined>;
  hasChildren(tenantId: string, id: string, tx?: Executor): Promise<boolean>;
  findManyByIds(tenantId: string, ids: string[], tx?: Executor): Promise<ItemGroupRow[]>;
  /** Ids of the groups of these kinds whose name contains the text. */
  idsMatching(tenantId: string, text: string, kinds: ItemGroupKind[], tx?: Executor): Promise<string[]>;
  count(tenantId: string, kind: ItemGroupKind, tx?: Executor): Promise<number>;
  create(tenantId: string, data: { kind: ItemGroupKind; name: string; parentId: string | null }, tx?: Executor): Promise<ItemGroupRow>;
  rename(tenantId: string, id: string, name: string, tx?: Executor): Promise<ItemGroupRow | undefined>;
  remove(tenantId: string, id: string, tx?: Executor): Promise<boolean>;
}

export class DrizzleItemGroupRepository implements ItemGroupRepository {
  constructor(private readonly db: Database) {}

  list(tenantId: string, kind?: ItemGroupKind, tx: Executor = this.db) {
    return tx
      .select()
      .from(itemGroups)
      .where(and(eq(itemGroups.tenantId, tenantId), kind ? eq(itemGroups.kind, kind) : undefined))
      .orderBy(desc(itemGroups.createdAt), desc(itemGroups.id));
  }

  async findById(tenantId: string, id: string, tx: Executor = this.db) {
    const [row] = await tx.select().from(itemGroups).where(and(eq(itemGroups.tenantId, tenantId), eq(itemGroups.id, id))).limit(1);
    return row;
  }

  async hasChildren(tenantId: string, id: string, tx: Executor = this.db) {
    const rows = await tx.select({ id: itemGroups.id }).from(itemGroups).where(and(eq(itemGroups.tenantId, tenantId), eq(itemGroups.parentId, id))).limit(1);
    return rows.length > 0;
  }

  async findByName(tenantId: string, kind: ItemGroupKind, name: string, parentId: string | null, tx: Executor = this.db) {
    const [row] = await tx
      .select()
      .from(itemGroups)
      .where(and(eq(itemGroups.tenantId, tenantId), eq(itemGroups.kind, kind), parentId ? eq(itemGroups.parentId, parentId) : isNull(itemGroups.parentId), sql`lower(${itemGroups.name}) = lower(${name})`))
      .limit(1);
    return row;
  }

  findManyByIds(tenantId: string, ids: string[], tx: Executor = this.db) {
    if (ids.length === 0) return Promise.resolve([]);
    return tx.select().from(itemGroups).where(and(eq(itemGroups.tenantId, tenantId), inArray(itemGroups.id, ids)));
  }

  async idsMatching(tenantId: string, text: string, kinds: ItemGroupKind[], tx: Executor = this.db) {
    const rows = await tx
      .select({ id: itemGroups.id })
      .from(itemGroups)
      .where(and(eq(itemGroups.tenantId, tenantId), inArray(itemGroups.kind, kinds), sql`${itemGroups.name} ilike ${likeContains(text)}`));
    return rows.map((r) => r.id);
  }

  async count(tenantId: string, kind: ItemGroupKind, tx: Executor = this.db) {
    const [row] = await tx.select({ n: sql<number>`count(*)::int` }).from(itemGroups).where(and(eq(itemGroups.tenantId, tenantId), eq(itemGroups.kind, kind)));
    return row?.n ?? 0;
  }

  async create(tenantId: string, data: { kind: ItemGroupKind; name: string; parentId: string | null }, tx: Executor = this.db) {
    const [row] = await tx.insert(itemGroups).values({ ...data, tenantId }).returning();
    return row!;
  }

  async rename(tenantId: string, id: string, name: string, tx: Executor = this.db) {
    const [row] = await tx.update(itemGroups).set({ name }).where(and(eq(itemGroups.tenantId, tenantId), eq(itemGroups.id, id))).returning();
    return row;
  }

  async remove(tenantId: string, id: string, tx: Executor = this.db) {
    const rows = await tx.delete(itemGroups).where(and(eq(itemGroups.tenantId, tenantId), eq(itemGroups.id, id))).returning({ id: itemGroups.id });
    return rows.length > 0;
  }
}
