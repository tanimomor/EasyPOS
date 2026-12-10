import type { CreateTargetDto, Page, TargetDto, TargetListQuery, UpdateTargetDto } from '@easypos/shared';
import { NotFoundError } from '../../lib/errors';
import { offsetOf, toPage } from '../../lib/pagination';
import { toTargetDto } from './target.mapper';
import type { TargetRepository } from './target.repository';

export class TargetService {
  constructor(private readonly repository: TargetRepository) {}

  async list(tenantId: string, q: TargetListQuery): Promise<Page<TargetDto>> {
    const { page, limit, ...filter } = q;
    const { rows, total } = await this.repository.list(tenantId, { ...filter, limit, offset: offsetOf(page, limit) });
    return toPage(rows.map(toTargetDto), total, page, limit);
  }

  async create(tenantId: string, input: CreateTargetDto): Promise<TargetDto> {
    const row = await this.repository.create(tenantId, input);
    return toTargetDto(row);
  }

  async update(tenantId: string, id: string, input: UpdateTargetDto): Promise<TargetDto> {
    const row = await this.repository.update(tenantId, id, input);
    if (!row) throw new NotFoundError('Target');
    return toTargetDto(row);
  }
}
