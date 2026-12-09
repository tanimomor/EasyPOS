import type { CardListQuery, ClientDto, ClientListQuery, MembershipCardRowDto, ClientStatsDto, CreateClientDto, CreateMembershipCardDto, MembershipCardDto, NextInvoiceDto, Page, RoadDto } from '@easypos/shared';
import type { Database } from '../../db/client';
import { withTransaction, type Executor } from '../../db/transaction';
import { shopDate, type Clock } from '../../lib/clock';
import { BadRequestError, ConflictError, NotFoundError } from '../../lib/errors';
import { offsetOf, toPage } from '../../lib/pagination';
import type { UserService } from '../users';
import { toCardDto, toCardRowDto, toClientDto, toRoadDto } from './client.mapper';
import type { ClientRepository, ClientRow, NewEntry } from './client.repository';

export interface ClientServiceDeps {
  db: Database;
  repository: ClientRepository;
  users: UserService;
  clock: Clock;
}

const month = (date: string) => date.slice(0, 7).replace('-', '');

export class ClientService {
  constructor(private readonly deps: ClientServiceDeps) {}

  async list(tenantId: string, q: ClientListQuery): Promise<Page<ClientDto>> {
    const { page, limit, ...filter } = q;
    const { rows, total } = await this.deps.repository.list(tenantId, { ...filter, limit, offset: offsetOf(page, limit) });
    return toPage(await this.withBalances(tenantId, rows), total, page, limit);
  }

  async getById(tenantId: string, id: string): Promise<ClientDto> {
    const row = await this.deps.repository.findById(tenantId, id);
    if (!row) throw new NotFoundError('Client');
    return (await this.withBalances(tenantId, [row]))[0]!;
  }

  async nextCode(tenantId: string): Promise<NextInvoiceDto> {
    const { db, repository, clock } = this.deps;
    const seq = await withTransaction(db, (tx) => repository.nextSeq(tenantId, tx));
    return { invoiceNo: this.codeOf(shopDate(clock.now()), seq) };
  }

  async create(tenantId: string, actorId: string, input: CreateClientDto): Promise<ClientDto> {
    const { db, repository, users, clock } = this.deps;
    if (input.roadId && !(await repository.findRoad(tenantId, input.roadId))) throw new BadRequestError('invalid_reference', 'Road does not exist');
    const actor = await users.getById(tenantId, actorId);
    return withTransaction(db, async (tx) => {
      const seq = await repository.nextSeq(tenantId, tx);
      const row = await repository.create(
        tenantId,
        { ...input, category: input.type === 'supplier' ? '' : input.category, seq, code: this.codeOf(shopDate(clock.now()), seq), entryBy: actor?.name ?? 'Unknown' },
        tx,
      );
      return toClientDto(row, 0);
    });
  }

  stats(tenantId: string): Promise<ClientStatsDto> {
    return this.deps.repository.counts(tenantId);
  }

  /**
   * For purchases and sales, inside their transaction: the client with the balance as it is now.
   * The row stays held until the transaction ends.
   */
  async lockForAccount(tenantId: string, id: string, tx: Executor): Promise<ClientDto> {
    const row = await this.deps.repository.lock(tenantId, id, tx);
    if (!row) throw new NotFoundError('Client');
    const totals = await this.deps.repository.entryTotals(tenantId, [id], tx);
    return toClientDto(row, totals.get(id) ?? 0);
  }

  /** Adds account lines; a line of nothing is left out. Call it inside the transaction of whatever caused them. */
  record(tenantId: string, entries: NewEntry[], tx?: Executor): Promise<void> {
    return this.deps.repository.addEntries(tenantId, entries.filter((e) => e.amount !== 0), tx);
  }

  async listRoads(tenantId: string): Promise<RoadDto[]> {
    return (await this.deps.repository.listRoads(tenantId)).map(toRoadDto);
  }

  async createRoad(tenantId: string, name: string): Promise<RoadDto> {
    if (await this.deps.repository.findRoadByName(tenantId, name)) throw new ConflictError('name_taken', `${name} already exists`);
    return toRoadDto(await this.deps.repository.createRoad(tenantId, name));
  }

  async renameRoad(tenantId: string, id: string, name: string): Promise<RoadDto> {
    const same = await this.deps.repository.findRoadByName(tenantId, name);
    if (same && same.id !== id) throw new ConflictError('name_taken', `${name} already exists`);
    const row = await this.deps.repository.renameRoad(tenantId, id, name);
    if (!row) throw new NotFoundError('Road');
    return toRoadDto(row);
  }

  async removeRoad(tenantId: string, id: string): Promise<void> {
    if (!(await this.deps.repository.findRoad(tenantId, id))) throw new NotFoundError('Road');
    const used = await this.deps.repository.countOnRoad(tenantId, id);
    if (used > 0) throw new ConflictError('in_use', `Road is used by ${used} client${used === 1 ? '' : 's'}, so it cannot be deleted`);
    await this.deps.repository.removeRoad(tenantId, id);
  }

  async listCards(tenantId: string, q: CardListQuery): Promise<Page<MembershipCardRowDto>> {
    const { rows, total } = await this.deps.repository.listCards(tenantId, { limit: q.limit, search: q.search, offset: offsetOf(q.page, q.limit) });
    return toPage(rows.map(toCardRowDto), total, q.page, q.limit);
  }

  async nextCardNo(tenantId: string): Promise<NextInvoiceDto> {
    const { repository, clock } = this.deps;
    return { invoiceNo: `CD-${month(shopDate(clock.now()))}.${(await repository.cardCount(tenantId)) + 1}.1` };
  }

  async createCard(tenantId: string, actorId: string, input: CreateMembershipCardDto): Promise<MembershipCardDto> {
    const { repository, users } = this.deps;
    const client = await repository.findById(tenantId, input.clientId);
    if (!client) throw new NotFoundError('Client');
    if (client.type === 'supplier') throw new BadRequestError('not_a_customer', `${client.name} is a supplier; a card needs a customer`);
    if (await repository.findCard(tenantId, input.cardNo)) throw new ConflictError('card_taken', `The card number ${input.cardNo} is already used`);
    const actor = await users.getById(tenantId, actorId);
    return toCardDto(await repository.createCard(tenantId, { ...input, entryBy: actor?.name ?? 'Unknown' }));
  }

  private codeOf(date: string, seq: number) {
    return `C-${month(date)}.${seq}.1`;
  }

  private async withBalances(tenantId: string, rows: ClientRow[]): Promise<ClientDto[]> {
    const totals = await this.deps.repository.entryTotals(tenantId, rows.map((r) => r.id));
    return rows.map((r) => toClientDto(r, totals.get(r.id) ?? 0));
  }
}
