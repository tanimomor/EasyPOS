import type { ProductFlag } from '@easypos/shared';
import { and, asc, desc, eq, inArray, or, sql, type SQL } from 'drizzle-orm';
import type { Database } from '../../db/client';
import type { Executor } from '../../db/transaction';
import { likeContains } from '../../lib/like';
import { barcodeChanges } from './barcode-change.schema';
import { products } from './product.schema';

export type ProductRow = typeof products.$inferSelect;
export type BarcodeChangeRow = typeof barcodeChanges.$inferSelect;
export type NewProduct = Omit<typeof products.$inferInsert, 'id' | 'tenantId' | 'createdAt' | 'updatedAt'>;
export type ProductChanges = Omit<NewProduct, 'code' | 'entryBy'>;

export interface ProductFilter {
  text?: string;
  /** Categories and companies whose name matches the text. */
  groupIds: string[];
  flags: ProductFlag[];
  sort: 'newest' | 'stock';
  limit: number;
  offset: number;
}

export interface NewBarcodeChange {
  productId: string;
  itemName: string;
  firstCode: string;
  previousCode: string;
  newCode: string;
  entryBy: string;
  branch: string;
}

export interface ProductRepository {
  list(tenantId: string, filter: ProductFilter, tx?: Executor): Promise<{ rows: ProductRow[]; total: number }>;
  findById(tenantId: string, id: string, tx?: Executor): Promise<ProductRow | undefined>;
  findByCode(tenantId: string, code: string, tx?: Executor): Promise<ProductRow | undefined>;
  findCodesByIds(tenantId: string, ids: string[], tx?: Executor): Promise<Array<{ id: string; code: string }>>;
  findManyByIds(tenantId: string, ids: string[], tx?: Executor): Promise<ProductRow[]>;
  setPrices(tenantId: string, id: string, prices: Partial<Pick<ProductRow, 'purchasePrice' | 'salesPrice' | 'wholesalePrice'>>, tx?: Executor): Promise<void>;
  /** The biggest number among codes made like I1234, or 0. */
  maxGeneratedNumber(tenantId: string, tx?: Executor): Promise<number>;
  count(tenantId: string, tx?: Executor): Promise<number>;
  /** True if any item uses this category, department, company or unit. */
  isGroupUsed(tenantId: string, groupId: string, tx?: Executor): Promise<boolean>;
  create(tenantId: string, data: NewProduct, tx?: Executor): Promise<ProductRow>;
  update(tenantId: string, id: string, data: ProductChanges, tx?: Executor): Promise<ProductRow | undefined>;
  setCode(tenantId: string, id: string, code: string, tx?: Executor): Promise<ProductRow | undefined>;
  addChange(tenantId: string, data: NewBarcodeChange, tx?: Executor): Promise<BarcodeChangeRow>;
  firstCodeOf(tenantId: string, productId: string, tx?: Executor): Promise<string | undefined>;
  listChanges(tenantId: string, text: string | undefined, limit: number, offset: number, tx?: Executor): Promise<{ rows: BarcodeChangeRow[]; total: number }>;
}

export class DrizzleProductRepository implements ProductRepository {
  constructor(private readonly db: Database) {}

  async list(tenantId: string, f: ProductFilter, tx: Executor = this.db) {
    const conditions: Array<SQL | undefined> = [eq(products.tenantId, tenantId)];
    if (f.text) {
      const like = likeContains(f.text);
      conditions.push(
        or(
          sql`${products.name} ilike ${like}`,
          sql`${products.code} ilike ${like}`,
          f.groupIds.length ? inArray(products.categoryId, f.groupIds) : undefined,
          f.groupIds.length ? inArray(products.companyId, f.groupIds) : undefined,
          f.groupIds.length ? inArray(products.subcategoryId, f.groupIds) : undefined,
          f.groupIds.length ? inArray(products.supplierId, f.groupIds) : undefined,
        ),
      );
    }
    for (const flag of f.flags) conditions.push(eq(products[flag], true));
    const where = and(...conditions);

    // The stock of an item is the sum of its movements (the stock module's table), read here only to sort by it.
    const stock = sql`coalesce((select sum(m.quantity) from stock_movements m where m.tenant_id = ${products.tenantId} and m.product_id = ${products.id}), 0)`;
    const order = f.sort === 'stock' ? [asc(stock), desc(products.createdAt)] : [desc(products.createdAt), desc(products.id)];

    const [rows, [count]] = await Promise.all([
      tx.select().from(products).where(where).orderBy(...order).limit(f.limit).offset(f.offset),
      tx.select({ n: sql<number>`count(*)::int` }).from(products).where(where),
    ]);
    return { rows, total: count?.n ?? 0 };
  }

  async findById(tenantId: string, id: string, tx: Executor = this.db) {
    const [row] = await tx.select().from(products).where(and(eq(products.tenantId, tenantId), eq(products.id, id))).limit(1);
    return row;
  }

  async findByCode(tenantId: string, code: string, tx: Executor = this.db) {
    const [row] = await tx.select().from(products).where(and(eq(products.tenantId, tenantId), sql`lower(${products.code}) = lower(${code})`)).limit(1);
    return row;
  }

  findCodesByIds(tenantId: string, ids: string[], tx: Executor = this.db) {
    if (ids.length === 0) return Promise.resolve([]);
    return tx.select({ id: products.id, code: products.code }).from(products).where(and(eq(products.tenantId, tenantId), inArray(products.id, ids)));
  }

  findManyByIds(tenantId: string, ids: string[], tx: Executor = this.db) {
    if (ids.length === 0) return Promise.resolve([]);
    return tx.select().from(products).where(and(eq(products.tenantId, tenantId), inArray(products.id, ids)));
  }

  async setPrices(tenantId: string, id: string, prices: Partial<Pick<ProductRow, 'purchasePrice' | 'salesPrice' | 'wholesalePrice'>>, tx: Executor = this.db) {
    if (Object.keys(prices).length === 0) return;
    await tx.update(products).set(prices).where(and(eq(products.tenantId, tenantId), eq(products.id, id)));
  }

  async maxGeneratedNumber(tenantId: string, tx: Executor = this.db) {
    const [row] = await tx
      .select({ n: sql<string | null>`max(substring(${products.code} from 2)::bigint)` })
      .from(products)
      .where(and(eq(products.tenantId, tenantId), sql`${products.code} ~ '^I[0-9]{1,15}$'`));
    return row?.n ? Number(row.n) : 0;
  }

  async count(tenantId: string, tx: Executor = this.db) {
    const [row] = await tx.select({ n: sql<number>`count(*)::int` }).from(products).where(eq(products.tenantId, tenantId));
    return row?.n ?? 0;
  }

  async isGroupUsed(tenantId: string, groupId: string, tx: Executor = this.db) {
    const rows = await tx
      .select({ id: products.id })
      .from(products)
      .where(and(eq(products.tenantId, tenantId), or(eq(products.categoryId, groupId), eq(products.departmentId, groupId), eq(products.companyId, groupId), eq(products.unitId, groupId), eq(products.subcategoryId, groupId), eq(products.supplierId, groupId))))
      .limit(1);
    return rows.length > 0;
  }

  async create(tenantId: string, data: NewProduct, tx: Executor = this.db) {
    const [row] = await tx.insert(products).values({ ...data, tenantId }).returning();
    return row!;
  }

  async update(tenantId: string, id: string, data: ProductChanges, tx: Executor = this.db) {
    const [row] = await tx.update(products).set(data).where(and(eq(products.tenantId, tenantId), eq(products.id, id))).returning();
    return row;
  }

  async setCode(tenantId: string, id: string, code: string, tx: Executor = this.db) {
    const [row] = await tx.update(products).set({ code }).where(and(eq(products.tenantId, tenantId), eq(products.id, id))).returning();
    return row;
  }

  async addChange(tenantId: string, data: NewBarcodeChange, tx: Executor = this.db) {
    const [row] = await tx.insert(barcodeChanges).values({ ...data, tenantId }).returning();
    return row!;
  }

  async firstCodeOf(tenantId: string, productId: string, tx: Executor = this.db) {
    const [row] = await tx
      .select({ code: barcodeChanges.firstCode })
      .from(barcodeChanges)
      .where(and(eq(barcodeChanges.tenantId, tenantId), eq(barcodeChanges.productId, productId)))
      .orderBy(asc(barcodeChanges.createdAt))
      .limit(1);
    return row?.code;
  }

  async listChanges(tenantId: string, text: string | undefined, limit: number, offset: number, tx: Executor = this.db) {
    const like = text ? likeContains(text) : undefined;
    const where = and(
      eq(barcodeChanges.tenantId, tenantId),
      like ? or(sql`${barcodeChanges.itemName} ilike ${like}`, sql`${barcodeChanges.newCode} ilike ${like}`, sql`${barcodeChanges.previousCode} ilike ${like}`, sql`${barcodeChanges.firstCode} ilike ${like}`) : undefined,
    );
    const [rows, [count]] = await Promise.all([
      tx.select().from(barcodeChanges).where(where).orderBy(desc(barcodeChanges.createdAt), desc(barcodeChanges.id)).limit(limit).offset(offset),
      tx.select({ n: sql<number>`count(*)::int` }).from(barcodeChanges).where(where),
    ]);
    return { rows, total: count?.n ?? 0 };
  }
}
