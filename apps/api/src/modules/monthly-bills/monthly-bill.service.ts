import type {
  BillingDto,
  BillingLineOutDto,
  BillingListQuery,
  BillItemDto,
  BillItemListQuery,
  BillSettingDto,
  BillSettingListQuery,
  CreateBillingDto,
  CreateBillItemDto,
  CreateBillSettingDto,
  Page,
  UpdateBillItemDto,
} from '@easypos/shared';
import type { Database } from '../../db/client';
import { withTransaction } from '../../db/transaction';
import { shopDate, type Clock } from '../../lib/clock';
import { NotFoundError } from '../../lib/errors';
import { offsetOf, toPage } from '../../lib/pagination';
import type { UserService } from '../users';
import type { BillItemRepository } from './bill-item.repository';
import type { BillSettingRepository } from './bill-setting.repository';
import type { BillingRepository } from './billing.repository';
import { toBillingDto, toBillItemDto, toBillSettingDto } from './monthly-bill.mapper';

export interface MonthlyBillServiceDeps {
  db: Database;
  items: BillItemRepository;
  billings: BillingRepository;
  settings: BillSettingRepository;
  users: UserService;
  clock: Clock;
}

const taxNetOf = (total: number, discountPct: number | null, discountAmt: number, taxPct: number | null, taxAmt: number) => {
  const discount = discountPct !== null ? Math.round((total * discountPct) / 100) : discountAmt;
  const tax = taxPct !== null ? Math.round(((total - discount) * taxPct) / 100) : taxAmt;
  return { discount, tax, net: Math.max(0, total - discount + tax) };
};

export class MonthlyBillService {
  constructor(private readonly deps: MonthlyBillServiceDeps) {}

  // ---- bill items ----
  async listItems(tenantId: string, q: BillItemListQuery): Promise<Page<BillItemDto>> {
    const { page, limit, ...filter } = q;
    const { rows, total } = await this.deps.items.list(tenantId, { ...filter, limit, offset: offsetOf(page, limit) });
    return toPage(rows.map(toBillItemDto), total, page, limit);
  }

  async createItem(tenantId: string, actorId: string, input: CreateBillItemDto): Promise<BillItemDto> {
    const { db, items, users } = this.deps;
    const actor = await users.getById(tenantId, actorId);
    return withTransaction(db, async (tx) => {
      const seq = await items.nextSeq(tenantId, tx);
      const row = await items.create(tenantId, { ...input, seq, code: `GBI${String(seq).padStart(5, '0')}`, entryBy: actor?.name ?? 'Unknown' }, tx);
      return toBillItemDto(row);
    });
  }

  async updateItem(tenantId: string, id: string, input: UpdateBillItemDto): Promise<BillItemDto> {
    const row = await this.deps.items.update(tenantId, id, input);
    if (!row) throw new NotFoundError('Bill item');
    return toBillItemDto(row);
  }

  // ---- billing ----
  async listBillings(tenantId: string, q: BillingListQuery): Promise<Page<BillingDto>> {
    const { billings } = this.deps;
    const { page, limit, ...filter } = q;
    const { rows, total } = await billings.list(tenantId, { ...filter, limit, offset: offsetOf(page, limit) });
    return toPage(rows.map(toBillingDto), total, page, limit);
  }

  /** Every line's amount and the bill's total/net are worked out here, never trusted from the screen. */
  async createBilling(tenantId: string, actorId: string, input: CreateBillingDto): Promise<BillingDto> {
    const { db, items, billings, users, clock } = this.deps;
    const billItems = await Promise.all(input.lines.map((l) => items.findById(tenantId, l.billItemId)));
    const lines: BillingLineOutDto[] = input.lines.map((l, i) => {
      const item = billItems[i];
      if (!item) throw new NotFoundError('Bill item');
      return { ...l, code: item.code, name: item.name, amount: l.qty * l.price };
    });
    const total = lines.reduce((a, l) => a + l.amount, 0);
    const { discount, tax, net } = taxNetOf(total, input.discountPct, input.discountAmt, input.taxPct, input.taxAmt);
    const actor = await users.getById(tenantId, actorId);
    const date = shopDate(clock.now());
    return withTransaction(db, async (tx) => {
      const seq = await billings.nextSeq(tenantId, tx);
      const row = await billings.create(
        tenantId,
        {
          seq, billNo: `GB-${date.slice(0, 7).replace('-', '')}.${seq}`, date: input.date, clientName: input.clientName, mobile: input.mobile, address: input.address, employee: input.employee,
          remarks: input.remarks, recurring: input.recurring, discountPct: input.discountPct, discountAmt: discount, taxPct: input.taxPct, taxAmt: tax, qty: lines.reduce((a, l) => a + l.qty, 0),
          total, net, lines, entryBy: actor?.name ?? 'Unknown',
        },
        tx,
      );
      return toBillingDto(row);
    });
  }

  // ---- bill settings ----
  async listSettings(tenantId: string, q: BillSettingListQuery): Promise<Page<BillSettingDto>> {
    const { settings } = this.deps;
    const { page, limit, ...filter } = q;
    const { rows, total } = await settings.list(tenantId, { ...filter, limit, offset: offsetOf(page, limit) });
    return toPage(rows.map(toBillSettingDto), total, page, limit);
  }

  async createSetting(tenantId: string, input: CreateBillSettingDto): Promise<BillSettingDto> {
    const { discount, tax, net } = taxNetOf(input.total, input.discountPct, input.discountAmt, input.taxPct, input.taxAmt);
    const row = await this.deps.settings.create(tenantId, { ...input, discountAmt: discount, taxAmt: tax, net });
    return toBillSettingDto(row);
  }
}
