import type { CheckEntryDirection, CheckEntryDto, CheckEntryListQuery, CreateCheckEntryDto, CreatePendingCheckDto, NextInvoiceDto, Page, PendingCheckDto, PendingCheckListQuery, UpdateCheckEntryDto, UpdatePendingCheckDto } from '@easypos/shared';
import type { Database } from '../../db/client';
import { withTransaction } from '../../db/transaction';
import { NotFoundError } from '../../lib/errors';
import { offsetOf, toPage } from '../../lib/pagination';
import type { BankService } from '../banks';
import type { UserService } from '../users';
import type { CheckEntryRepository } from './check-entry.repository';
import { toCheckEntryDto, toPendingCheckDto } from './check.mapper';
import type { PendingCheckRepository } from './pending-check.repository';

export interface CheckServiceDeps {
  db: Database;
  pending: PendingCheckRepository;
  entries: CheckEntryRepository;
  banks: BankService;
  users: UserService;
}

const PREFIX: Record<CheckEntryDirection, string> = { receive: 'PCR', payment: 'PCP' };

export class CheckService {
  constructor(private readonly deps: CheckServiceDeps) {}

  async list(tenantId: string, q: PendingCheckListQuery): Promise<Page<PendingCheckDto>> {
    const { page, limit, ...filter } = q;
    const { rows, total } = await this.deps.pending.list(tenantId, { ...filter, limit, offset: offsetOf(page, limit) });
    return toPage(rows.map(toPendingCheckDto), total, page, limit);
  }

  async create(tenantId: string, actorId: string, input: CreatePendingCheckDto): Promise<PendingCheckDto> {
    const { db, pending, users } = this.deps;
    const actor = await users.getById(tenantId, actorId);
    return withTransaction(db, async (tx) => {
      const seq = await pending.nextSeq(tenantId, tx);
      const row = await pending.create(tenantId, { ...input, seq, voucher: `PCE-${seq}`, entryBy: actor?.name ?? 'Unknown' }, tx);
      return toPendingCheckDto(row);
    });
  }

  async update(tenantId: string, id: string, input: UpdatePendingCheckDto): Promise<PendingCheckDto> {
    const row = await this.deps.pending.update(tenantId, id, input);
    if (!row) throw new NotFoundError('Pending check');
    return toPendingCheckDto(row);
  }

  async remove(tenantId: string, id: string): Promise<void> {
    const removed = await this.deps.pending.remove(tenantId, id);
    if (!removed) throw new NotFoundError('Pending check');
  }

  async listEntries(tenantId: string, direction: CheckEntryDirection, q: CheckEntryListQuery): Promise<Page<CheckEntryDto>> {
    const { entries } = this.deps;
    const { page, limit, ...filter } = q;
    const { rows, total } = await entries.list(tenantId, direction, { ...filter, limit, offset: offsetOf(page, limit) });
    return toPage(rows.map(toCheckEntryDto), total, page, limit);
  }

  /** The balance shown is the matching pending check's amount, at the moment this voucher is saved. */
  async createEntry(tenantId: string, actorId: string, direction: CheckEntryDirection, input: CreateCheckEntryDto): Promise<CheckEntryDto> {
    const { db, pending, entries, banks, users } = this.deps;
    const [actor, matching, bank] = await Promise.all([
      users.getById(tenantId, actorId),
      input.checkNo ? pending.findByCheckNo(tenantId, direction === 'receive' ? 'Receive' : 'Send', input.checkNo) : undefined,
      input.bankId ? banks.findAccount(tenantId, input.bankId) : undefined,
    ]);
    if (input.bankId && !bank) throw new NotFoundError('Bank account');
    return withTransaction(db, async (tx) => {
      const seq = await entries.nextSeq(tenantId, direction, tx);
      const row = await entries.create(
        tenantId,
        {
          direction, seq, voucher: `${PREFIX[direction]}-${seq}`, date: input.date, clientCode: input.clientCode, name: input.name, address: input.address, mobile: input.mobile,
          checkNo: input.checkNo, balance: matching?.amount ?? 0, mode: input.mode, bankId: input.bankId, bankName: bank?.accountName ?? '', amount: input.amount, note: input.note,
          entryBy: actor?.name ?? 'Unknown',
        },
        tx,
      );
      return toCheckEntryDto(row);
    });
  }

  async updateEntry(tenantId: string, id: string, input: UpdateCheckEntryDto): Promise<CheckEntryDto> {
    const { entries, banks } = this.deps;
    const bank = input.bankId ? await banks.findAccount(tenantId, input.bankId) : undefined;
    if (input.bankId && !bank) throw new NotFoundError('Bank account');
    const row = await entries.update(tenantId, id, { ...input, bankName: bank?.accountName ?? (input.bankId === null ? '' : undefined) });
    if (!row) throw new NotFoundError('Check voucher');
    return toCheckEntryDto(row);
  }
}
