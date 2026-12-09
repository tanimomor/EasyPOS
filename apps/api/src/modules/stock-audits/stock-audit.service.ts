import type { CreateStockAuditDto, Page, StockAuditDto, StockAuditListQuery, UpdateStockAuditDto } from '@easypos/shared';
import { NotFoundError } from '../../lib/errors';
import { offsetOf, toPage } from '../../lib/pagination';
import type { ProductService } from '../products';
import type { StockService } from '../stock';
import type { UserService } from '../users';
import { toStockAuditDto } from './stock-audit.mapper';
import type { StockAuditRepository } from './stock-audit.repository';

export interface StockAuditServiceDeps {
  repository: StockAuditRepository;
  products: ProductService;
  stock: StockService;
  users: UserService;
}

export class StockAuditService {
  constructor(private readonly deps: StockAuditServiceDeps) {}

  async list(tenantId: string, q: StockAuditListQuery): Promise<Page<StockAuditDto>> {
    const { repository, products } = this.deps;
    const { page, limit, ...filter } = q;
    const { rows, total } = await repository.list(tenantId, { ...filter, limit, offset: offsetOf(page, limit) });
    const items = await products.snapshots(tenantId, rows.map((r) => r.productId));
    const dtos = rows.map((r) => toStockAuditDto(r, items.get(r.productId)?.code ?? '', items.get(r.productId)?.name ?? ''));
    return toPage(dtos, total, page, limit);
  }

  /** The system stock is read here, never trusted from the screen; counting the same item again on the same day replaces the first count. */
  async create(tenantId: string, actorId: string, input: CreateStockAuditDto): Promise<StockAuditDto> {
    const { repository, products, stock, users } = this.deps;
    const product = await products.getById(tenantId, input.productId);
    const [actor, stocks] = await Promise.all([users.getById(tenantId, actorId), stock.balances(tenantId, [input.productId])]);
    const row = await repository.upsert(tenantId, { date: input.date, productId: input.productId, stock: stocks.get(input.productId) ?? 0, physical: input.physical, entryBy: actor?.name ?? 'Unknown' });
    return toStockAuditDto(row, product.code, product.name);
  }

  async update(tenantId: string, id: string, input: UpdateStockAuditDto): Promise<StockAuditDto> {
    const { repository, products } = this.deps;
    const row = await repository.update(tenantId, id, input.physical);
    if (!row) throw new NotFoundError('Stock audit line');
    const item = (await products.snapshots(tenantId, [row.productId])).get(row.productId);
    return toStockAuditDto(row, item?.code ?? '', item?.name ?? '');
  }

  async remove(tenantId: string, id: string): Promise<void> {
    const removed = await this.deps.repository.remove(tenantId, id);
    if (!removed) throw new NotFoundError('Stock audit line');
  }
}
