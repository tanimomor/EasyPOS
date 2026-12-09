import type {
  BarcodeChangeDto,
  ChangeCodeDto,
  CreateProductDto,
  Page,
  ProductDto,
  ProductListQuery,
  ProductStatsDto,
  SearchPageQuery,
  UpdateProductDto,
} from '@easypos/shared';
import type { Database } from '../../db/client';
import { withTransaction, type Executor } from '../../db/transaction';
import { BadRequestError, ConflictError, NotFoundError } from '../../lib/errors';
import { offsetOf, toPage } from '../../lib/pagination';
import { shopFolder, type PictureStorage } from '../../lib/storage';
import type { ItemGroupService } from '../item-groups';
import type { StockService } from '../stock';
import type { TenantService } from '../tenants';
import type { UserService } from '../users';
import { toBarcodeChangeDto, toProductDto } from './product.mapper';
import type { ProductRepository, ProductRow } from './product.repository';

export interface ProductServiceDeps {
  db: Database;
  repository: ProductRepository;
  groups: ItemGroupService;
  stock: StockService;
  users: UserService;
  tenants: TenantService;
  storage: PictureStorage;
}

/** The code the Add Item form starts with: I and the next number after the biggest one made so far. */
const FIRST_GENERATED_NUMBER = 100_001;

export class ProductService {
  constructor(private readonly deps: ProductServiceDeps) {}

  async list(tenantId: string, q: ProductListQuery): Promise<Page<ProductDto>> {
    const { repository, groups } = this.deps;
    // "Category" and "Company" are searched by their names, so find which groups match first.
    const groupIds = q.search ? await groups.idsMatching(tenantId, q.search, ['category', 'subcategory', 'company', 'supplier']) : [];
    const { rows, total } = await repository.list(tenantId, { text: q.search, groupIds, flags: q.flags, sort: q.sort, limit: q.limit, offset: offsetOf(q.page, q.limit) });
    return toPage(await this.withStock(tenantId, rows), total, q.page, q.limit);
  }

  async getById(tenantId: string, id: string): Promise<ProductDto> {
    const row = await this.deps.repository.findById(tenantId, id);
    if (!row) throw new NotFoundError('Item');
    return (await this.withStock(tenantId, [row]))[0]!;
  }

  async getByCode(tenantId: string, code: string): Promise<ProductDto> {
    const row = await this.deps.repository.findByCode(tenantId, code);
    if (!row) throw new NotFoundError('Item');
    return (await this.withStock(tenantId, [row]))[0]!;
  }

  async nextCode(tenantId: string): Promise<string> {
    const max = await this.deps.repository.maxGeneratedNumber(tenantId);
    return `I${Math.max(max + 1, FIRST_GENERATED_NUMBER)}`;
  }

  async create(tenantId: string, actorId: string, input: CreateProductDto): Promise<ProductDto> {
    const { repository, users } = this.deps;
    await this.checkGroups(tenantId, input);
    this.checkImage(tenantId, input.imageUrl);
    if (await repository.findByCode(tenantId, input.code)) throw new ConflictError('code_taken', `The code ${input.code} is already used by another item`);
    const actor = await users.getById(tenantId, actorId);
    const row = await repository.create(tenantId, { ...input, entryBy: actor?.name ?? 'Unknown' });
    return toProductDto(row, 0);
  }

  async update(tenantId: string, id: string, input: UpdateProductDto): Promise<ProductDto> {
    await this.checkGroups(tenantId, input);
    this.checkImage(tenantId, input.imageUrl);
    const before = await this.deps.repository.findById(tenantId, id);
    const row = await this.deps.repository.update(tenantId, id, input);
    if (!row) throw new NotFoundError('Item');
    // The old picture is no use any more. The item is already saved, so failing to delete it is not an error.
    if (before?.imageUrl && before.imageUrl !== row.imageUrl) await this.deps.storage.remove(before.imageUrl).catch(() => undefined);
    return (await this.withStock(tenantId, [row]))[0]!;
  }

  /** Changes the barcode and writes the line that Item Barcode Change shows, together or not at all. */
  async changeCode(tenantId: string, actorId: string, id: string, input: ChangeCodeDto): Promise<BarcodeChangeDto> {
    const { db, repository, users, tenants } = this.deps;
    return withTransaction(db, async (tx) => {
      const current = await repository.findById(tenantId, id, tx);
      if (!current) throw new NotFoundError('Item');
      if (input.newCode.toLowerCase() === current.code.toLowerCase()) throw new ConflictError('same_code', 'The new code is the same as the current one');
      if (await repository.findByCode(tenantId, input.newCode, tx)) throw new ConflictError('code_taken', `The code ${input.newCode} is already used by another item`);
      const [actor, shop, first] = await Promise.all([users.getById(tenantId, actorId), tenants.getById(tenantId), repository.firstCodeOf(tenantId, id, tx)]);
      await repository.setCode(tenantId, id, input.newCode, tx);
      const line = await repository.addChange(
        tenantId,
        { productId: id, itemName: current.name, firstCode: first ?? current.code, previousCode: current.code, newCode: input.newCode, entryBy: actor?.name ?? 'Unknown', branch: shop?.name ?? '' },
        tx,
      );
      return toBarcodeChangeDto(line);
    });
  }

  async listChanges(tenantId: string, q: SearchPageQuery): Promise<Page<BarcodeChangeDto>> {
    const { rows, total } = await this.deps.repository.listChanges(tenantId, q.search, q.limit, offsetOf(q.page, q.limit));
    return toPage(rows.map(toBarcodeChangeDto), total, q.page, q.limit);
  }

  /** For the dashboard: the items with the least stock, empty and negative ones first. */
  async lowStock(tenantId: string, limit: number): Promise<ProductDto[]> {
    const { rows } = await this.deps.repository.list(tenantId, { groupIds: [], flags: ['active'], sort: 'stock', limit, offset: 0 });
    return this.withStock(tenantId, rows);
  }

  async stats(tenantId: string): Promise<ProductStatsDto> {
    const [products, categories] = await Promise.all([this.deps.repository.count(tenantId), this.deps.groups.count(tenantId, 'category')]);
    return { products, categories };
  }

  isGroupUsed(tenantId: string, groupId: string): Promise<boolean> {
    return this.deps.repository.isGroupUsed(tenantId, groupId);
  }

  /** What each item is called now, for the rows of an invoice. A missing id is simply not in the answer. */
  async snapshots(tenantId: string, ids: string[]): Promise<Map<string, { code: string; name: string; unit: string; category: string; nonCountStock: boolean }>> {
    const rows = await this.deps.repository.findManyByIds(tenantId, [...new Set(ids)]);
    const groups = await this.deps.groups.namesByIds(tenantId, [...new Set(rows.flatMap((r) => [r.unitId, r.categoryId]))]);
    return new Map(rows.map((r) => [r.id, { code: r.code, name: r.name, unit: groups.get(r.unitId) ?? '', category: groups.get(r.categoryId) ?? '', nonCountStock: r.nonCountStock }]));
  }

  /** A purchase sets what the item cost and what it sells for from now on. A price of 0 is left as it was. */
  setPrices(tenantId: string, id: string, prices: { purchasePrice: number; salesPrice: number; wholesalePrice: number }, tx: Executor): Promise<void> {
    const changed = Object.fromEntries(Object.entries(prices).filter(([, v]) => v > 0));
    return this.deps.repository.setPrices(tenantId, id, changed, tx);
  }

  /** The current code of each item, for screens of other modules that list items by id. */
  async codesByIds(tenantId: string, ids: string[]): Promise<Map<string, string>> {
    const rows = await this.deps.repository.findCodesByIds(tenantId, [...new Set(ids)]);
    return new Map(rows.map((r) => [r.id, r.code]));
  }

  /** An item may only show a picture that this shop uploaded. */
  private checkImage(tenantId: string, url: string) {
    if (url && !this.deps.storage.holds(url, shopFolder(tenantId))) throw new BadRequestError('invalid_image', 'This picture was not uploaded by your shop');
  }

  private async checkGroups(tenantId: string, i: { categoryId: string; departmentId: string; companyId: string; unitId: string; subcategoryId: string | null; supplierId: string | null }) {
    const refs: Array<{ id: string; kind: 'category' | 'department' | 'company' | 'unit' | 'supplier' }> = [
      { id: i.categoryId, kind: 'category' },
      { id: i.departmentId, kind: 'department' },
      { id: i.companyId, kind: 'company' },
      { id: i.unitId, kind: 'unit' },
    ];
    if (i.supplierId) refs.push({ id: i.supplierId, kind: 'supplier' });
    await this.deps.groups.ensureKinds(tenantId, refs);
    if (i.subcategoryId) await this.deps.groups.ensureSubcategoryOf(tenantId, i.subcategoryId, i.categoryId);
  }

  private async withStock(tenantId: string, rows: ProductRow[]): Promise<ProductDto[]> {
    const balances = await this.deps.stock.balances(tenantId, rows.map((r) => r.id));
    return rows.map((r) => toProductDto(r, balances.get(r.id) ?? 0));
  }
}
