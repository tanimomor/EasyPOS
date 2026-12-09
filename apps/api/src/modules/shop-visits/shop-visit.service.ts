import type { CreateShopVisitDto, Page, ShopVisitDto, ShopVisitListQuery, UpdateShopVisitDto } from '@easypos/shared';
import { NotFoundError } from '../../lib/errors';
import { offsetOf, toPage } from '../../lib/pagination';
import type { UserService } from '../users';
import { toShopVisitDto } from './shop-visit.mapper';
import type { ShopVisitRepository } from './shop-visit.repository';

export interface ShopVisitServiceDeps {
  repository: ShopVisitRepository;
  users: UserService;
}

export class ShopVisitService {
  constructor(private readonly deps: ShopVisitServiceDeps) {}

  async list(tenantId: string, q: ShopVisitListQuery): Promise<Page<ShopVisitDto>> {
    const { page, limit, ...filter } = q;
    const { rows, total } = await this.deps.repository.list(tenantId, { ...filter, limit, offset: offsetOf(page, limit) });
    return toPage(rows.map(toShopVisitDto), total, page, limit);
  }

  async create(tenantId: string, actorId: string, input: CreateShopVisitDto): Promise<ShopVisitDto> {
    const { repository, users } = this.deps;
    const actor = await users.getById(tenantId, actorId);
    const row = await repository.create(tenantId, { ...input, entryBy: actor?.name ?? 'Unknown' });
    return toShopVisitDto(row);
  }

  async update(tenantId: string, id: string, input: UpdateShopVisitDto): Promise<ShopVisitDto> {
    const row = await this.deps.repository.update(tenantId, id, input);
    if (!row) throw new NotFoundError('Shop visit');
    return toShopVisitDto(row);
  }

  async remove(tenantId: string, id: string): Promise<void> {
    const removed = await this.deps.repository.remove(tenantId, id);
    if (!removed) throw new NotFoundError('Shop visit');
  }
}
