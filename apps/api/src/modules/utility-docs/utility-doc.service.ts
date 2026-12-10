import type { CreateUtilityDocDto, Page, UtilityDocDto, UtilityDocKind, UtilityDocLineOutDto, UtilityDocListQuery } from '@easypos/shared';
import type { Database } from '../../db/client';
import { withTransaction } from '../../db/transaction';
import { shopDate, type Clock } from '../../lib/clock';
import { NotFoundError } from '../../lib/errors';
import { offsetOf, toPage } from '../../lib/pagination';
import type { ProductService } from '../products';
import type { UserService } from '../users';
import { toUtilityDocDto } from './utility-doc.mapper';
import type { UtilityDocRepository } from './utility-doc.repository';

export interface UtilityDocServiceDeps {
  db: Database;
  repository: UtilityDocRepository;
  products: ProductService;
  users: UserService;
  clock: Clock;
}

const PREFIX: Record<UtilityDocKind, string> = { transfer: 'TR', quotation: 'Q', chalan: 'CH', damage: 'DM' };

export class UtilityDocService {
  constructor(private readonly deps: UtilityDocServiceDeps) {}

  async list(tenantId: string, kind: UtilityDocKind, q: UtilityDocListQuery): Promise<Page<UtilityDocDto>> {
    const { repository } = this.deps;
    const { page, limit, ...filter } = q;
    const { rows, total } = await repository.list(tenantId, kind, { ...filter, limit, offset: offsetOf(page, limit) });
    return toPage(rows.map(toUtilityDocDto), total, page, limit);
  }

  /** Every line's amount and the document's totals are worked out here, never trusted from the screen. It moves no stock. */
  async create(tenantId: string, actorId: string, kind: UtilityDocKind, input: CreateUtilityDocDto): Promise<UtilityDocDto> {
    const { db, repository, products, users, clock } = this.deps;
    const items = await products.snapshots(tenantId, input.lines.map((l) => l.itemId));
    const lines: UtilityDocLineOutDto[] = input.lines.map((l) => {
      const item = items.get(l.itemId);
      if (!item) throw new NotFoundError('Item');
      return { ...l, itemCode: item.code, name: item.name, unit: item.unit, amount: l.qty * l.price };
    });
    const total = lines.reduce((a, l) => a + l.qty * l.price, 0);
    const discountAmt = input.discountPct !== null ? Math.round((total * input.discountPct) / 100) : input.discountAmt;
    const net = Math.max(0, total + input.transport + input.others - discountAmt);
    const cash = input.cashAuto ? net : input.cash;
    const due = net - cash;
    const actor = await users.getById(tenantId, actorId);
    const date = shopDate(clock.now());
    return withTransaction(db, async (tx) => {
      const seq = await repository.nextSeq(tenantId, kind, tx);
      const row = await repository.create(
        tenantId,
        {
          kind, seq, invoice: `${PREFIX[kind]}-${date.slice(0, 7).replace('-', '')}.${seq}`, date: input.date, fromBranch: input.fromBranch, toBranch: input.toBranch, clientCode: input.clientCode,
          clientName: input.clientName, mobile: input.mobile, address: input.address, damageType: input.damageType, remarks: input.remarks, transport: input.transport, others: input.others,
          discountPct: input.discountPct, discountAmt, cash, cashAuto: input.cashAuto, total, net, due, itemCount: lines.length, totalQty: lines.reduce((a, l) => a + l.qty, 0), lines, entryBy: actor?.name ?? 'Unknown',
        },
        tx,
      );
      return toUtilityDocDto(row);
    });
  }

  async remove(tenantId: string, kind: UtilityDocKind, id: string): Promise<void> {
    const removed = await this.deps.repository.remove(tenantId, kind, id);
    if (!removed) throw new NotFoundError('Document');
  }
}
