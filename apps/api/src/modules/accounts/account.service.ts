import type {
  AccountItemDto,
  AccountItemListQuery,
  CashAdjustmentDto,
  CashAdjustmentListQuery,
  CashTransferDto,
  CashTransferListQuery,
  CreateAccountItemDto,
  CreateCashAdjustmentDto,
  CreateCashTransferDto,
  CreateItemWiseDto,
  CreateOtherBillDto,
  CreateVoucherDto,
  ItemWiseDirection,
  ItemWiseDto,
  ItemWiseListQuery,
  OtherBillDto,
  OtherBillListQuery,
  Page,
  UpdateAccountItemDto,
  VoucherDirection,
  VoucherDto,
  VoucherLineOutDto,
  VoucherListQuery,
} from '@easypos/shared';
import type { Database } from '../../db/client';
import { withTransaction } from '../../db/transaction';
import { shopDate, type Clock } from '../../lib/clock';
import { NotFoundError } from '../../lib/errors';
import { offsetOf, toPage } from '../../lib/pagination';
import type { EmployeeService } from '../employees';
import type { SettingService } from '../settings';
import type { UserService } from '../users';
import type { AccountItemRepository } from './account-item.repository';
import { toAccountItemDto, toCashAdjustmentDto, toCashTransferDto, toItemWiseDto, toOtherBillDto, toVoucherDto } from './account.mapper';
import type { CashRepository } from './cash.repository';
import type { ItemWiseRepository } from './item-wise.repository';
import type { OtherBillRepository } from './other-bill.repository';
import type { VoucherRepository } from './voucher.repository';

export interface AccountServiceDeps {
  db: Database;
  items: AccountItemRepository;
  vouchers: VoucherRepository;
  itemWise: ItemWiseRepository;
  otherBills: OtherBillRepository;
  cash: CashRepository;
  users: UserService;
  employees: EmployeeService;
  settings: SettingService;
  clock: Clock;
}

const linesOf = (lines: Array<{ name: string; qty: number; price: number }>): VoucherLineOutDto[] => lines.map((l) => ({ ...l, amount: l.qty * l.price }));
const totalOf = (lines: VoucherLineOutDto[]) => lines.reduce((a, l) => a + l.amount, 0);

export class AccountService {
  constructor(private readonly deps: AccountServiceDeps) {}

  // ---- account items ----
  async listItems(tenantId: string, q: AccountItemListQuery): Promise<Page<AccountItemDto>> {
    const { page, limit, ...filter } = q;
    const { rows, total } = await this.deps.items.list(tenantId, { ...filter, limit, offset: offsetOf(page, limit) });
    return toPage(rows.map(toAccountItemDto), total, page, limit);
  }

  async createItem(tenantId: string, input: CreateAccountItemDto): Promise<AccountItemDto> {
    const { db, items } = this.deps;
    return withTransaction(db, async (tx) => {
      const itemId = await items.nextItemId(tenantId, tx);
      const row = await items.create(tenantId, { ...input, itemId }, tx);
      return toAccountItemDto(row);
    });
  }

  async updateItem(tenantId: string, id: string, input: UpdateAccountItemDto): Promise<AccountItemDto> {
    const row = await this.deps.items.update(tenantId, id, input);
    if (!row) throw new NotFoundError('Account item');
    return toAccountItemDto(row);
  }

  async removeItem(tenantId: string, id: string): Promise<void> {
    const removed = await this.deps.items.remove(tenantId, id);
    if (!removed) throw new NotFoundError('Account item');
  }

  // ---- income / expense vouchers ----
  async listVouchers(tenantId: string, direction: VoucherDirection, q: VoucherListQuery): Promise<Page<VoucherDto>> {
    const { vouchers } = this.deps;
    const { page, limit, ...filter } = q;
    const { rows, total } = await vouchers.list(tenantId, direction, { ...filter, limit, offset: offsetOf(page, limit) });
    return toPage(rows.map(toVoucherDto), total, page, limit);
  }

  /** The lines' amounts and the total are worked out here, never trusted from the screen. */
  async createVoucher(tenantId: string, actorId: string, direction: VoucherDirection, input: CreateVoucherDto): Promise<VoucherDto> {
    const { db, vouchers, users, clock } = this.deps;
    const actor = await users.getById(tenantId, actorId);
    const date = shopDate(clock.now());
    const lines = linesOf(input.lines);
    const total = totalOf(lines);
    return withTransaction(db, async (tx) => {
      const seq = await vouchers.nextSeq(tenantId, direction, tx);
      const invoice = `${direction === 'income' ? 'IN' : 'E'}-${date.slice(0, 7).replace('-', '')}.${seq}`;
      const row = await vouchers.create(tenantId, { direction, seq, invoice, date: input.date, invoiceType: input.invoiceType, payType: input.payType, bankName: input.bankName, note: input.note, cash: input.cash, total, itemNames: lines.map((l) => l.name).join(', '), lines, entryBy: actor?.name ?? 'Unknown' }, tx);
      return toVoucherDto(row);
    });
  }

  async removeVoucher(tenantId: string, direction: VoucherDirection, id: string): Promise<void> {
    const removed = await this.deps.vouchers.remove(tenantId, direction, id);
    if (!removed) throw new NotFoundError('Voucher');
  }

  // ---- item-wise income / expense ----
  async listItemWise(tenantId: string, direction: ItemWiseDirection, q: ItemWiseListQuery): Promise<Page<ItemWiseDto>> {
    const { itemWise } = this.deps;
    const { page, limit, ...filter } = q;
    const { rows, total } = await itemWise.list(tenantId, direction, { ...filter, limit, offset: offsetOf(page, limit) });
    return toPage(rows.map(toItemWiseDto), total, page, limit);
  }

  async createItemWise(tenantId: string, actorId: string, direction: ItemWiseDirection, input: CreateItemWiseDto): Promise<ItemWiseDto> {
    const { db, itemWise, users, clock } = this.deps;
    const actor = await users.getById(tenantId, actorId);
    const date = shopDate(clock.now());
    return withTransaction(db, async (tx) => {
      const seq = await itemWise.nextSeq(tenantId, direction, tx);
      const invoice = `${direction === 'income' ? 'I-IN' : 'I-EX'}-${date.slice(0, 7).replace('-', '')}.${seq}`;
      const row = await itemWise.create(tenantId, { ...input, direction, seq, invoice, entryBy: actor?.name ?? 'Unknown' }, tx);
      return toItemWiseDto(row);
    });
  }

  async removeItemWise(tenantId: string, direction: ItemWiseDirection, id: string): Promise<void> {
    const removed = await this.deps.itemWise.remove(tenantId, direction, id);
    if (!removed) throw new NotFoundError('Item wise entry');
  }

  // ---- other bills ----
  async listOtherBills(tenantId: string, q: OtherBillListQuery): Promise<Page<OtherBillDto>> {
    const { otherBills } = this.deps;
    const { page, limit, ...filter } = q;
    const { rows, total } = await otherBills.list(tenantId, { ...filter, limit, offset: offsetOf(page, limit) });
    return toPage(rows.map(toOtherBillDto), total, page, limit);
  }

  async createOtherBill(tenantId: string, actorId: string, input: CreateOtherBillDto): Promise<OtherBillDto> {
    const { db, otherBills, users, clock } = this.deps;
    const actor = await users.getById(tenantId, actorId);
    const date = shopDate(clock.now());
    const lines = linesOf(input.lines);
    const total = totalOf(lines);
    const due = Math.max(0, total - input.cash);
    return withTransaction(db, async (tx) => {
      const seq = await otherBills.nextSeq(tenantId, tx);
      const invoice = `OB-${date.slice(0, 7).replace('-', '')}.${seq}`;
      const row = await otherBills.create(tenantId, { invoice, seq, date: input.date, name: input.name, address: input.address, mobile: input.mobile, remarks: input.remarks, cash: input.cash, total, due, lines, entryBy: actor?.name ?? 'Unknown' }, tx);
      return toOtherBillDto(row);
    });
  }

  // ---- cash transfer ----
  async listCashTransfers(tenantId: string, q: CashTransferListQuery): Promise<Page<CashTransferDto>> {
    const { cash } = this.deps;
    const { page, limit, ...filter } = q;
    const { rows, total } = await cash.listTransfers(tenantId, { ...filter, limit, offset: offsetOf(page, limit) });
    return toPage(rows.map(toCashTransferDto), total, page, limit);
  }

  async createCashTransfer(tenantId: string, actorId: string, input: CreateCashTransferDto): Promise<CashTransferDto> {
    const { db, cash, users, clock } = this.deps;
    const actor = await users.getById(tenantId, actorId);
    const date = shopDate(clock.now());
    return withTransaction(db, async (tx) => {
      const seq = await cash.nextTransferSeq(tenantId, tx);
      const row = await cash.createTransfer(tenantId, { ...input, seq, invoice: `CT-${date.slice(0, 7).replace('-', '')}.${seq}`, entryBy: actor?.name ?? 'Unknown' }, tx);
      return toCashTransferDto(row);
    });
  }

  async removeCashTransfer(tenantId: string, id: string): Promise<void> {
    const removed = await this.deps.cash.removeTransfer(tenantId, id);
    if (!removed) throw new NotFoundError('Cash transfer');
  }

  // ---- cash adjustment ----
  async listCashAdjustments(tenantId: string, q: CashAdjustmentListQuery): Promise<Page<CashAdjustmentDto>> {
    const { cash, employees } = this.deps;
    const { page, limit, ...filter } = q;
    const { rows, total } = await cash.listAdjustments(tenantId, { ...filter, limit, offset: offsetOf(page, limit) });
    const branch = await this.deps.settings.getBranchInfo(tenantId);
    const items = await Promise.all(
      rows.map(async (r) => {
        const employee = r.employeeId ? await employees.getById(tenantId, r.employeeId).catch(() => undefined) : undefined;
        return toCashAdjustmentDto(r, employee?.name ?? '', branch.branchId, branch.name);
      }),
    );
    return toPage(items, total, page, limit);
  }

  async createCashAdjustment(tenantId: string, input: CreateCashAdjustmentDto): Promise<CashAdjustmentDto> {
    const { db, cash, employees, settings, clock } = this.deps;
    const [employee, branch] = await Promise.all([input.employeeId ? employees.getById(tenantId, input.employeeId).catch(() => undefined) : undefined, settings.getBranchInfo(tenantId)]);
    const date = shopDate(clock.now());
    return withTransaction(db, async (tx) => {
      const seq = await cash.nextAdjustmentSeq(tenantId, tx);
      const row = await cash.createAdjustment(tenantId, { ...input, seq, invoice: `CA-${date.slice(0, 7).replace('-', '')}.${seq}` }, tx);
      return toCashAdjustmentDto(row, employee?.name ?? '', branch.branchId, branch.name);
    });
  }

  async removeCashAdjustment(tenantId: string, id: string): Promise<void> {
    const removed = await this.deps.cash.removeAdjustment(tenantId, id);
    if (!removed) throw new NotFoundError('Cash adjustment');
  }
}
