import type { CreateReminderDto, Page, ReminderDto, ReminderListQuery, UpdateReminderDto } from '@easypos/shared';
import type { Database } from '../../db/client';
import { withTransaction } from '../../db/transaction';
import { NotFoundError } from '../../lib/errors';
import { offsetOf, toPage } from '../../lib/pagination';
import type { UserService } from '../users';
import { toReminderDto } from './reminder.mapper';
import type { ReminderRepository } from './reminder.repository';

export interface ReminderServiceDeps {
  db: Database;
  repository: ReminderRepository;
  users: UserService;
}

export class ReminderService {
  constructor(private readonly deps: ReminderServiceDeps) {}

  async list(tenantId: string, q: ReminderListQuery): Promise<Page<ReminderDto>> {
    const { page, limit, ...filter } = q;
    const { rows, total } = await this.deps.repository.list(tenantId, { ...filter, limit, offset: offsetOf(page, limit) });
    return toPage(rows.map(toReminderDto), total, page, limit);
  }

  async create(tenantId: string, actorId: string, input: CreateReminderDto): Promise<ReminderDto> {
    const { db, repository, users } = this.deps;
    const actor = await users.getById(tenantId, actorId);
    return withTransaction(db, async (tx) => {
      const seq = await repository.nextSeq(tenantId, tx);
      const row = await repository.create(tenantId, { ...input, seq, invoiceNo: `REM-${String(seq).padStart(5, '0')}`, entryBy: actor?.name ?? 'Unknown' }, tx);
      return toReminderDto(row);
    });
  }

  async update(tenantId: string, id: string, input: UpdateReminderDto): Promise<ReminderDto> {
    const row = await this.deps.repository.update(tenantId, id, input);
    if (!row) throw new NotFoundError('Reminder');
    return toReminderDto(row);
  }
}
