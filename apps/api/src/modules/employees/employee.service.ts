import type { CreateEmployeeDto, EmployeeDto, EmployeeListQuery, NextInvoiceDto, Page, UpdateEmployeeDto } from '@easypos/shared';
import type { Database } from '../../db/client';
import { withTransaction } from '../../db/transaction';
import { shopDate, type Clock } from '../../lib/clock';
import { BadRequestError, NotFoundError } from '../../lib/errors';
import { offsetOf, toPage } from '../../lib/pagination';
import type { UserService } from '../users';
import { toEmployeeDto } from './employee.mapper';
import type { EmployeeRepository } from './employee.repository';

export interface EmployeeServiceDeps {
  db: Database;
  repository: EmployeeRepository;
  users: UserService;
  clock: Clock;
}

/** "EMP-202612.1.1" */
const codeOf = (date: string, seq: number) => `EMP-${date.slice(0, 7).replace('-', '')}.${seq}.1`;

export class EmployeeService {
  constructor(private readonly deps: EmployeeServiceDeps) {}

  async list(tenantId: string, q: EmployeeListQuery): Promise<Page<EmployeeDto>> {
    const { page, limit, ...filter } = q;
    const { rows, total } = await this.deps.repository.list(tenantId, { ...filter, limit, offset: offsetOf(page, limit) });
    return toPage(rows.map(toEmployeeDto), total, page, limit);
  }

  async getById(tenantId: string, id: string): Promise<EmployeeDto> {
    const row = await this.deps.repository.findById(tenantId, id);
    if (!row) throw new NotFoundError('Employee');
    return toEmployeeDto(row);
  }

  async nextCode(tenantId: string): Promise<NextInvoiceDto> {
    const { db, repository, clock } = this.deps;
    const seq = await withTransaction(db, (tx) => repository.nextSeq(tenantId, tx));
    return { invoiceNo: codeOf(shopDate(clock.now()), seq) };
  }

  async create(tenantId: string, actorId: string, input: CreateEmployeeDto): Promise<EmployeeDto> {
    const { db, repository, users, clock } = this.deps;
    const actor = await users.getById(tenantId, actorId);
    return withTransaction(db, async (tx) => {
      const seq = await repository.nextSeq(tenantId, tx);
      const row = await repository.create(tenantId, { ...input, seq, code: codeOf(shopDate(clock.now()), seq), entryBy: actor?.name ?? 'Unknown' }, tx);
      return toEmployeeDto(row);
    });
  }

  async update(tenantId: string, id: string, input: UpdateEmployeeDto): Promise<EmployeeDto> {
    const { repository } = this.deps;
    const current = await repository.findById(tenantId, id);
    if (!current) throw new NotFoundError('Employee');
    const joinDate = input.joinDate ?? current.joinDate;
    const endDate = input.endDate ?? current.endDate;
    if (joinDate && endDate && endDate < joinDate) throw new BadRequestError('invalid_dates', 'End Date is before the Join Date');
    const row = await repository.update(tenantId, id, input);
    return toEmployeeDto(row!);
  }
}
