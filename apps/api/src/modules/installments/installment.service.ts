import type { CreateInstallmentDto, InstallmentDto, InstallmentListQuery, Page, UpdateInstallmentDto } from '@easypos/shared';
import type { Database } from '../../db/client';
import { withTransaction } from '../../db/transaction';
import { shopDate, type Clock } from '../../lib/clock';
import { NotFoundError } from '../../lib/errors';
import { offsetOf, toPage } from '../../lib/pagination';
import { toInstallmentDto } from './installment.mapper';
import type { InstallmentRepository } from './installment.repository';

export interface InstallmentServiceDeps {
  db: Database;
  repository: InstallmentRepository;
  clock: Clock;
}

export class InstallmentService {
  constructor(private readonly deps: InstallmentServiceDeps) {}

  async list(tenantId: string, q: InstallmentListQuery): Promise<Page<InstallmentDto>> {
    const { page, limit, ...filter } = q;
    const { rows, total } = await this.deps.repository.list(tenantId, { ...filter, limit, offset: offsetOf(page, limit) });
    return toPage(rows.map(toInstallmentDto), total, page, limit);
  }

  async create(tenantId: string, input: CreateInstallmentDto): Promise<InstallmentDto> {
    const { db, repository, clock } = this.deps;
    const date = shopDate(clock.now());
    return withTransaction(db, async (tx) => {
      const seq = await repository.nextSeq(tenantId, tx);
      const row = await repository.create(tenantId, { ...input, seq, installmentId: `INST-${date.slice(0, 7).replace('-', '')}.${seq}.1` }, tx);
      return toInstallmentDto(row);
    });
  }

  async update(tenantId: string, id: string, input: UpdateInstallmentDto): Promise<InstallmentDto> {
    const row = await this.deps.repository.update(tenantId, id, input);
    if (!row) throw new NotFoundError('Installment');
    return toInstallmentDto(row);
  }
}
