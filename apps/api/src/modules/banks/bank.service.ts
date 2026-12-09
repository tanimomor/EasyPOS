import type { BankDto, BankEntryDirection, BankEntryDto, BankEntryListQuery, BankListQuery, CreateBankDto, CreateBankEntryDto, NextInvoiceDto, Page, UpdateBankDto } from '@easypos/shared';
import type { Database } from '../../db/client';
import { withTransaction } from '../../db/transaction';
import { shopDate, type Clock } from '../../lib/clock';
import { NotFoundError } from '../../lib/errors';
import { offsetOf, toPage } from '../../lib/pagination';
import type { UserService } from '../users';
import type { BankAccountRepository } from './bank-account.repository';
import type { BankEntryRepository } from './bank-entry.repository';
import { toBankDto, toBankEntryDto } from './bank.mapper';

export interface BankServiceDeps {
  db: Database;
  accounts: BankAccountRepository;
  entries: BankEntryRepository;
  users: UserService;
  clock: Clock;
}

const PREFIX: Record<BankEntryDirection, string> = { receive: 'BR', payment: 'BP', charge: 'BC' };
const invoiceOf = (direction: BankEntryDirection, date: string, seq: number) => `${PREFIX[direction]}-${date.slice(0, 7).replace('-', '')}.${seq}.1`;

export class BankService {
  constructor(private readonly deps: BankServiceDeps) {}

  /** For another module that only needs to name a bank account, not its balance. */
  async findAccount(tenantId: string, id: string): Promise<{ id: string; accountName: string } | undefined> {
    const row = await this.deps.accounts.findById(tenantId, id);
    return row && { id: row.id, accountName: row.accountName };
  }

  async list(tenantId: string, q: BankListQuery): Promise<Page<BankDto>> {
    const { accounts } = this.deps;
    const { page, limit, ...filter } = q;
    const { rows, total } = await accounts.list(tenantId, { ...filter, limit, offset: offsetOf(page, limit) });
    const sums = await accounts.sums(tenantId, rows.map((r) => r.id));
    const dtos = rows.map((r) => {
      const s = sums.get(r.id) ?? { receive: 0, payment: 0, charge: 0 };
      return toBankDto(r, r.opening + s.receive - s.payment - s.charge);
    });
    return toPage(dtos, total, page, limit);
  }

  async create(tenantId: string, actorId: string, input: CreateBankDto): Promise<BankDto> {
    const { accounts, users } = this.deps;
    const actor = await users.getById(tenantId, actorId);
    const row = await accounts.create(tenantId, { ...input, entryBy: actor?.name ?? 'Unknown' });
    return toBankDto(row, row.opening);
  }

  async update(tenantId: string, id: string, input: UpdateBankDto): Promise<BankDto> {
    const { accounts } = this.deps;
    const row = await accounts.update(tenantId, id, input);
    if (!row) throw new NotFoundError('Bank account');
    const sums = (await accounts.sums(tenantId, [id])).get(id) ?? { receive: 0, payment: 0, charge: 0 };
    return toBankDto(row, row.opening + sums.receive - sums.payment - sums.charge);
  }

  async listEntries(tenantId: string, direction: BankEntryDirection, q: BankEntryListQuery): Promise<Page<BankEntryDto>> {
    const { entries } = this.deps;
    const { page, limit, ...filter } = q;
    const { rows, total } = await entries.list(tenantId, direction, { ...filter, limit, offset: offsetOf(page, limit) });
    return toPage(rows.map(toBankEntryDto), total, page, limit);
  }

  async nextEntryInvoice(tenantId: string, direction: BankEntryDirection): Promise<NextInvoiceDto> {
    const { db, entries, clock } = this.deps;
    const seq = await withTransaction(db, (tx) => entries.nextSeq(tenantId, direction, tx));
    return { invoiceNo: invoiceOf(direction, shopDate(clock.now()), seq) };
  }

  async createEntry(tenantId: string, actorId: string, direction: BankEntryDirection, input: CreateBankEntryDto): Promise<BankEntryDto> {
    const { db, accounts, entries, users } = this.deps;
    const bank = await accounts.findById(tenantId, input.bankId);
    if (!bank) throw new NotFoundError('Bank account');
    const actor = await users.getById(tenantId, actorId);
    return withTransaction(db, async (tx) => {
      const seq = await entries.nextSeq(tenantId, direction, tx);
      const invoiceNo = invoiceOf(direction, input.date, seq);
      const row = await entries.create(
        tenantId,
        { direction, seq, invoiceNo, date: input.date, bankId: bank.id, bankName: bank.accountName, accountNo: bank.accountNo, address: bank.address, payMode: input.payMode, amount: input.amount, remarks: input.remarks, chargeType: input.chargeType, entryBy: actor?.name ?? 'Unknown' },
        tx,
      );
      return toBankEntryDto(row);
    });
  }
}
