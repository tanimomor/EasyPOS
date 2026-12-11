import type { CreateTicketDto, Page, TicketDto, TicketListQuery, UpdateTicketDto } from '@easypos/shared';
import type { Database } from '../../db/client';
import { withTransaction } from '../../db/transaction';
import { NotFoundError } from '../../lib/errors';
import { offsetOf, toPage } from '../../lib/pagination';
import type { UserService } from '../users';
import { toTicketDto } from './ticket.mapper';
import type { TicketRepository } from './ticket.repository';

export interface TicketServiceDeps {
  db: Database;
  repository: TicketRepository;
  users: UserService;
}

export class TicketService {
  constructor(private readonly deps: TicketServiceDeps) {}

  async list(tenantId: string, q: TicketListQuery): Promise<Page<TicketDto>> {
    const { page, limit, ...filter } = q;
    const { rows, total } = await this.deps.repository.list(tenantId, { ...filter, limit, offset: offsetOf(page, limit) });
    return toPage(rows.map(toTicketDto), total, page, limit);
  }

  async create(tenantId: string, actorId: string, input: CreateTicketDto): Promise<TicketDto> {
    const { db, repository, users } = this.deps;
    const actor = await users.getById(tenantId, actorId);
    return withTransaction(db, async (tx) => {
      const seq = await repository.nextSeq(tenantId, tx);
      const row = await repository.create(tenantId, { ...input, seq, ticketId: `TI-${String(seq).padStart(5, '0')}`, entryBy: actor?.name ?? 'Unknown' }, tx);
      return toTicketDto(row);
    });
  }

  async update(tenantId: string, id: string, input: UpdateTicketDto): Promise<TicketDto> {
    const row = await this.deps.repository.update(tenantId, id, input);
    if (!row) throw new NotFoundError('Ticket');
    return toTicketDto(row);
  }
}
