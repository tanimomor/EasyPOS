import type { ClientMoneyDirection, ClientMoneyDto, ClientMoneyListQuery, CreateClientMoneyDto, NextInvoiceDto, Page } from '@easypos/shared';
import type { Database } from '../../db/client';
import { withTransaction } from '../../db/transaction';
import { shopDate, type Clock } from '../../lib/clock';
import { BadRequestError } from '../../lib/errors';
import { offsetOf, toPage } from '../../lib/pagination';
import type { ClientService } from '../clients';
import type { UserService } from '../users';
import { toClientMoneyDto } from './client-money.mapper';
import type { ClientMoneyRepository } from './client-money.repository';

export interface ClientMoneyServiceDeps {
  db: Database;
  repository: ClientMoneyRepository;
  clients: ClientService;
  users: UserService;
  clock: Clock;
}

const PREFIX = { payment: 'CP', receive: 'CR' } as const;
const invoiceOf = (direction: ClientMoneyDirection, date: string, seq: number) => `${PREFIX[direction]}-${date.slice(0, 7).replace('-', '')}.${seq}.1`;

export class ClientMoneyService {
  constructor(private readonly deps: ClientMoneyServiceDeps) {}

  async list(tenantId: string, direction: ClientMoneyDirection, q: ClientMoneyListQuery): Promise<Page<ClientMoneyDto>> {
    const { page, limit, ...filter } = q;
    const { rows, total } = await this.deps.repository.list(tenantId, direction, { ...filter, limit, offset: offsetOf(page, limit) });
    return toPage(rows.map(toClientMoneyDto), total, page, limit);
  }

  async nextInvoice(tenantId: string, direction: ClientMoneyDirection): Promise<NextInvoiceDto> {
    const { db, repository, clock } = this.deps;
    const seq = await withTransaction(db, (tx) => repository.nextSeq(tenantId, direction, tx));
    return { invoiceNo: invoiceOf(direction, shopDate(clock.now()), seq) };
  }

  /**
   * Saves the money and its line on the client's account in one transaction. A receive lowers what the client owes us;
   * a payment raises what the client's balance is (what we owe a supplier falls). A discount counts like money.
   */
  async create(tenantId: string, actorId: string, direction: ClientMoneyDirection, input: CreateClientMoneyDto): Promise<ClientMoneyDto> {
    const { db, repository, clients, users } = this.deps;
    const actor = await users.getById(tenantId, actorId);
    return withTransaction(db, async (tx) => {
      const client = await clients.lockForAccount(tenantId, input.clientId, tx);
      if (direction === 'receive' && client.type === 'supplier') throw new BadRequestError('not_a_customer', `${client.name} is a supplier; a receive needs a customer`);
      if (direction === 'payment' && client.type === 'customer') throw new BadRequestError('not_a_supplier', `${client.name} is a customer; a payment needs a supplier`);
      const seq = await repository.nextSeq(tenantId, direction, tx);
      const invoiceNo = invoiceOf(direction, input.date, seq);
      const row = await repository.create(
        tenantId,
        { direction, seq, invoiceNo, date: input.date, clientId: client.id, clientCode: client.code, clientName: client.name, mobile: client.mobile, payMode: input.payMode, amount: input.amount, discount: input.discount, remarks: input.remarks, sms: input.sms, entryBy: actor?.name ?? 'Unknown' },
        tx,
      );
      const settled = input.amount + input.discount;
      await clients.record(
        tenantId,
        [{ clientId: client.id, date: input.date, kind: direction === 'receive' ? 'receipt' : 'payment', ref: invoiceNo, amount: direction === 'receive' ? -settled : settled }],
        tx,
      );
      return toClientMoneyDto(row);
    });
  }
}
