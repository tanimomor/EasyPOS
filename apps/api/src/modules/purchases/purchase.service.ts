import {
  documentTotals,
  type CreatePurchaseDto,
  type NextInvoiceDto,
  type Page,
  type PurchaseDto,
  type PurchaseKind,
  type PurchaseListQuery,
  type PurchaseSummaryDto,
} from '@easypos/shared';
import type { Database } from '../../db/client';
import { withTransaction, type Executor } from '../../db/transaction';
import { shopDate, shopTime, type Clock } from '../../lib/clock';
import { invoiceNumber, toNewLines } from '../../lib/document';
import { BadRequestError, ConflictError, NotFoundError } from '../../lib/errors';
import { offsetOf, toPage } from '../../lib/pagination';
import type { ClientService } from '../clients';
import type { ProductService } from '../products';
import type { StockService } from '../stock';
import type { UserService } from '../users';
import { toPurchaseDto } from './purchase.mapper';
import type { PurchaseRepository } from './purchase.repository';

export interface PurchaseServiceDeps {
  db: Database;
  repository: PurchaseRepository;
  clients: ClientService;
  products: ProductService;
  stock: StockService;
  users: UserService;
  clock: Clock;
}

const PREFIX: Record<PurchaseKind, string> = { 'purchase-order': 'PO', purchase: 'PU', 'purchase-return': 'PR' };
const STATUS: Record<PurchaseKind, string> = { 'purchase-order': 'Pending', purchase: 'Complete', 'purchase-return': 'Returned' };

export class PurchaseService {
  constructor(private readonly deps: PurchaseServiceDeps) {}

  async list(tenantId: string, q: PurchaseListQuery): Promise<Page<PurchaseDto>> {
    const { repository } = this.deps;
    const { page, limit, ...filter } = q;
    const { rows, total } = await repository.list(tenantId, { ...filter, limit, offset: offsetOf(page, limit) });
    const lines = await repository.linesOf(tenantId, rows.map((r) => r.id));
    return toPage(rows.map((r) => toPurchaseDto(r, lines)), total, page, limit);
  }

  async getById(tenantId: string, id: string): Promise<PurchaseDto> {
    const row = await this.deps.repository.findById(tenantId, id);
    if (!row) throw new NotFoundError('Purchase');
    return toPurchaseDto(row, await this.deps.repository.linesOf(tenantId, [id]));
  }

  async nextInvoice(tenantId: string, kind: PurchaseKind): Promise<NextInvoiceDto> {
    const { db, repository, clock } = this.deps;
    const seq = await withTransaction(db, (tx) => repository.nextSeq(tenantId, kind, tx));
    return { invoiceNo: invoiceNumber(PREFIX[kind], shopDate(clock.now()), seq) };
  }

  /**
   * Saves the document. A purchase brings stock in, sets the item's prices and adds what we owe to the supplier;
   * a return does the opposite; an order moves nothing. All of it is saved together or not at all.
   */
  async create(tenantId: string, actorId: string, input: CreatePurchaseDto): Promise<PurchaseDto> {
    const { db, repository, clients, products, users, clock } = this.deps;
    const { kind } = input;
    const isReturn = kind === 'purchase-return';
    const isOrder = kind === 'purchase-order';
    for (const l of input.lines) {
      const moved = l.qty + (isReturn ? l.damageQty : 0);
      if (l.qty < 0 || moved <= 0) throw new BadRequestError('bad_quantity', 'Qty must be more than zero');
    }
    const items = await products.snapshots(tenantId, input.lines.map((l) => l.productId));
    const lines = toNewLines(
      input.lines.map((l) => ({ ...l, damageQty: isReturn ? l.damageQty : 0 })),
      items,
    );
    const sums = documentTotals(isReturn, lines, input);
    if (sums.net < 0) throw new BadRequestError('bad_discount', 'The discount is more than the total');
    const cash = isOrder ? 0 : Math.min(input.cash, sums.net);
    const actor = await users.getById(tenantId, actorId);
    const now = clock.now();
    const date = shopDate(now);

    const id = await withTransaction(db, async (tx) => {
      const supplier = await clients.lockForAccount(tenantId, input.clientId, tx);
      if (supplier.type === 'customer') throw new BadRequestError('not_a_supplier', `${supplier.name} cannot be used here: a supplier is needed`);
      const orderQty = kind === 'purchase' && input.orderId ? await this.receiveOrder(tenantId, input.orderId, input.clientId, tx) : 0;
      if (isReturn && input.refId) await this.checkReference(tenantId, input.refId, input.clientId, tx);

      const seq = await repository.nextSeq(tenantId, kind, tx);
      const invoiceNo = invoiceNumber(PREFIX[kind], date, seq);
      const doc = await repository.create(
        tenantId,
        {
          kind,
          seq,
          invoiceNo,
          date,
          time: shopTime(now),
          clientId: supplier.id,
          clientCode: supplier.code,
          clientName: supplier.name,
          address: supplier.address,
          mobile: supplier.mobile,
          remarks: input.remarks,
          transport: input.transport,
          others: input.others,
          discount: input.discount,
          cash,
          total: sums.total,
          billingTotal: sums.billingTotal,
          net: sums.net,
          due: isOrder ? 0 : sums.net - cash,
          status: STATUS[kind],
          orderId: kind === 'purchase' ? input.orderId : null,
          orderQty,
          refId: isReturn ? input.refId : null,
          employee: '',
          payMode: 'Cash',
          delivered: false,
          entryBy: actor?.name ?? 'Unknown',
        },
        lines,
        tx,
      );
      if (!isOrder) await this.applyEffects(tenantId, { isReturn, invoiceNo, date, supplierId: supplier.id, net: sums.net, cash, lines: input.lines, items }, tx);
      return doc.id;
    });
    return this.getById(tenantId, id);
  }

  async summary(tenantId: string): Promise<PurchaseSummaryDto> {
    const { repository, clock } = this.deps;
    const [days, hours] = await Promise.all([
      repository.totalsByDay(tenantId, ['purchase', 'purchase-return']),
      repository.totalsByHour(tenantId, 'purchase', shopDate(clock.now())),
    ]);
    const sum = (kind: PurchaseKind) => days.filter((d) => d.kind === kind).reduce((a, d) => a + d.net, 0);
    return { totals: { purchase: sum('purchase'), purchaseReturn: sum('purchase-return') }, days, hours };
  }

  private async receiveOrder(tenantId: string, orderId: string, supplierId: string, tx: Executor): Promise<number> {
    const { repository } = this.deps;
    const order = await repository.findById(tenantId, orderId, tx);
    if (!order || order.kind !== 'purchase-order' || order.clientId !== supplierId) throw new BadRequestError('invalid_reference', "This is not this supplier's order");
    if (!(await repository.moveStatus(tenantId, orderId, 'Pending', 'Received', tx))) throw new ConflictError('order_closed', `${order.invoiceNo} is already received`);
    return (await repository.linesOf(tenantId, [orderId], tx)).reduce((a, l) => a + l.qty, 0);
  }

  private async checkReference(tenantId: string, refId: string, supplierId: string, tx: Executor) {
    const ref = await this.deps.repository.findById(tenantId, refId, tx);
    if (!ref || ref.kind !== 'purchase' || ref.clientId !== supplierId) throw new BadRequestError('invalid_reference', "This is not this supplier's purchase");
  }

  private async applyEffects(
    tenantId: string,
    e: {
      isReturn: boolean;
      invoiceNo: string;
      date: string;
      supplierId: string;
      net: number;
      cash: number;
      lines: CreatePurchaseDto['lines'];
      items: Map<string, { nonCountStock: boolean }>;
    },
    tx: Executor,
  ) {
    const { stock, clients, products } = this.deps;
    await stock.record(
      tenantId,
      e.lines
        .filter((l) => !e.items.get(l.productId)?.nonCountStock)
        .map((l) => ({
          productId: l.productId,
          quantity: e.isReturn ? -(l.qty + l.damageQty) : l.qty,
          reason: e.isReturn ? ('purchase-return' as const) : ('purchase' as const),
          ref: e.invoiceNo,
        })),
      tx,
    );
    if (!e.isReturn) {
      for (const l of e.lines) {
        await products.setPrices(tenantId, l.productId, { purchasePrice: l.price, salesPrice: l.retailPrice, wholesalePrice: l.wholesalePrice }, tx);
      }
    }
    // An account line is positive when the client owes us more, so a purchase (we owe them) is negative.
    const line = { clientId: e.supplierId, date: e.date, ref: e.invoiceNo };
    await clients.record(
      tenantId,
      e.isReturn
        ? [{ ...line, kind: 'purchase-return', amount: e.net }, { ...line, kind: 'receipt', amount: -e.cash }]
        : [{ ...line, kind: 'purchase', amount: -e.net }, { ...line, kind: 'payment', amount: e.cash }],
      tx,
    );
  }
}
