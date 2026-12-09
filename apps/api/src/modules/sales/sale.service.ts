import {
  documentTotals,
  formatTaka,
  type ClientDto,
  type CreateSaleDto,
  type NextInvoiceDto,
  type Page,
  type SaleDto,
  type SaleKind,
  type SaleListQuery,
  type SalesSummaryDto,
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
import { toSaleDto } from './sale.mapper';
import type { SaleRepository } from './sale.repository';

export interface SaleServiceDeps {
  db: Database;
  repository: SaleRepository;
  clients: ClientService;
  products: ProductService;
  stock: StockService;
  users: UserService;
  clock: Clock;
}

const PREFIX: Record<SaleKind, string> = { 'sales-order': 'SO', sale: 'SI', 'sales-return': 'SR' };
const STATUS: Record<SaleKind, string> = { 'sales-order': 'Pending', sale: 'Complete', 'sales-return': 'Returned' };

const daysBefore = (date: string, days: number) => new Date(Date.parse(`${date}T00:00:00Z`) - days * 86_400_000).toISOString().slice(0, 10);

export class SaleService {
  constructor(private readonly deps: SaleServiceDeps) {}

  async list(tenantId: string, q: SaleListQuery): Promise<Page<SaleDto>> {
    const { repository } = this.deps;
    const { page, limit, delivered, ...filter } = q;
    const { rows, total } = await repository.list(tenantId, {
      ...filter,
      // A held sale is not a sale yet: it is listed only when asked for.
      notStatus: filter.status === 'Hold' ? undefined : 'Hold',
      delivered: delivered === undefined ? undefined : delivered === 'true',
      limit,
      offset: offsetOf(page, limit),
    });
    const lines = await repository.linesOf(tenantId, rows.map((r) => r.id));
    return toPage(rows.map((r) => toSaleDto(r, lines)), total, page, limit);
  }

  async getById(tenantId: string, id: string): Promise<SaleDto> {
    const row = await this.deps.repository.findById(tenantId, id);
    if (!row) throw new NotFoundError('Sale');
    return toSaleDto(row, await this.deps.repository.linesOf(tenantId, [id]));
  }

  async nextInvoice(tenantId: string, kind: SaleKind): Promise<NextInvoiceDto> {
    const { db, repository, clock } = this.deps;
    const seq = await withTransaction(db, (tx) => repository.nextSeq(tenantId, kind, tx));
    return { invoiceNo: invoiceNumber(PREFIX[kind], shopDate(clock.now()), seq) };
  }

  /**
   * Saves the document. A sale takes stock out and adds the money to the customer's account; a return puts the good
   * pieces and the money back; an order and a held sale move nothing. All of it is saved together or not at all.
   */
  async create(tenantId: string, actorId: string, input: CreateSaleDto): Promise<SaleDto> {
    const { db, repository, clients, products, users, clock } = this.deps;
    const { kind } = input;
    const isReturn = kind === 'sales-return';
    const isOrder = kind === 'sales-order';
    const held = kind === 'sale' && input.hold;
    for (const l of input.lines) {
      const moved = l.qty + (isReturn ? l.damageQty : 0);
      const wrong = kind === 'sale' ? l.qty === 0 : l.qty < 0 || moved <= 0;
      if (wrong) throw new BadRequestError('bad_quantity', 'Qty must be more than zero');
    }
    if (isOrder && !input.clientId) throw new BadRequestError('needs_customer', 'Choose a customer for the order');
    const items = await products.snapshots(tenantId, input.lines.map((l) => l.productId));
    const lines = toNewLines(
      input.lines.map((l) => ({ ...l, damageQty: isReturn ? l.damageQty : 0 })),
      items,
    );
    const sums = documentTotals(isReturn, lines, input);
    if (sums.net < 0) throw new BadRequestError('negative_total', 'The total is below zero. Lower the discount, or use Sales Return for goods coming back');
    const cash = isOrder ? 0 : Math.min(input.cash, sums.net);
    const due = isOrder ? 0 : sums.net - cash;
    const movesMoney = !isOrder && !held;
    const actor = await users.getById(tenantId, actorId);
    const now = clock.now();
    const date = shopDate(now);

    const id = await withTransaction(db, async (tx) => {
      const customer = input.clientId ? await clients.lockForAccount(tenantId, input.clientId, tx) : null;
      if (customer?.type === 'supplier') throw new BadRequestError('not_a_customer', `${customer.name} cannot be used here: a customer is needed`);
      if (movesMoney && due > 0) this.checkCredit(kind, customer, due);

      const orderQty = kind === 'sale' && input.orderId && !held ? await this.billOrder(tenantId, input.orderId, input.clientId, tx) : 0;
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
          clientId: customer?.id ?? null,
          clientCode: customer?.code ?? '',
          clientName: customer?.name ?? 'Cash',
          address: customer?.address ?? '',
          mobile: customer?.mobile ?? '',
          remarks: input.remarks,
          transport: input.transport,
          others: input.others,
          discount: input.discount,
          cash,
          total: sums.total,
          billingTotal: 0,
          net: sums.net,
          due,
          status: held ? 'Hold' : STATUS[kind],
          orderId: kind === 'sale' ? input.orderId : null,
          orderQty,
          refId: isReturn ? input.refId : null,
          employee: input.employee,
          payMode: input.payMode,
          delivered: false,
          entryBy: actor?.name ?? 'Unknown',
        },
        lines,
        tx,
      );
      if (movesMoney) await this.applyEffects(tenantId, { isReturn, invoiceNo, date, customerId: customer?.id ?? null, net: sums.net, cash, lines: input.lines, items }, tx);
      return doc.id;
    });
    return this.getById(tenantId, id);
  }

  /**
   * Changes an order that is not billed yet. An order moved no stock and no money, so nothing has to be undone.
   * Its number, date and the person who entered it stay.
   */
  async updateOrder(tenantId: string, id: string, input: CreateSaleDto): Promise<SaleDto> {
    const { db, repository, clients, products } = this.deps;
    const order = await this.getById(tenantId, id);
    if (order.kind !== 'sales-order' || input.kind !== 'sales-order') throw new BadRequestError('not_an_order', 'Only a sales order can be changed');
    if (!input.clientId) throw new BadRequestError('needs_customer', 'Choose a customer for the order');
    if (input.lines.some((l) => l.qty <= 0)) throw new BadRequestError('bad_quantity', 'Qty must be more than zero');
    const items = await products.snapshots(tenantId, input.lines.map((l) => l.productId));
    const lines = toNewLines(input.lines.map((l) => ({ ...l, damageQty: 0 })), items);
    const sums = documentTotals(false, lines, input);
    if (sums.net < 0) throw new BadRequestError('negative_total', 'The total is below zero. Lower the discount');

    await withTransaction(db, async (tx) => {
      const customer = input.clientId ? await clients.lockForAccount(tenantId, input.clientId, tx) : null;
      if (customer?.type === 'supplier') throw new BadRequestError('not_a_customer', `${customer.name} cannot be used here: a customer is needed`);
      const changed = await repository.replace(
        tenantId,
        id,
        STATUS['sales-order'],
        {
          clientId: customer?.id ?? null,
          clientCode: customer?.code ?? '',
          clientName: customer?.name ?? 'Cash',
          address: customer?.address ?? '',
          mobile: customer?.mobile ?? '',
          remarks: input.remarks,
          transport: input.transport,
          others: input.others,
          discount: input.discount,
          total: sums.total,
          net: sums.net,
        },
        lines,
        tx,
      );
      if (!changed) throw new ConflictError('order_closed', `${order.invoiceNo} is already billed`);
    });
    return this.getById(tenantId, id);
  }

  /** Takes a held sale out of the hold list and hands it back, to be finished on the screen. */
  async resume(tenantId: string, id: string): Promise<SaleDto> {
    const doc = await this.getById(tenantId, id);
    if (!(await this.deps.repository.removeHold(tenantId, id))) throw new ConflictError('not_held', `${doc.invoiceNo} is not on hold`);
    return doc;
  }

  async deliver(tenantId: string, id: string): Promise<SaleDto> {
    const doc = await this.getById(tenantId, id);
    if (doc.kind !== 'sale' || doc.status === 'Hold') throw new BadRequestError('not_a_sale', 'Only a completed sale can be delivered');
    if (!(await this.deps.repository.markDelivered(tenantId, id))) throw new ConflictError('already_delivered', `${doc.invoiceNo} is already delivered`);
    return { ...doc, delivered: true };
  }

  async summary(tenantId: string): Promise<SalesSummaryDto> {
    const { repository, clock } = this.deps;
    const today = shopDate(clock.now());
    const [days, hours, pendingDeliveries, topProducts, latest, highest, month, year, all, todayCats, weekCats] = await Promise.all([
      repository.totalsByDay(tenantId, ['sale', 'sales-return']),
      repository.totalsByHour(tenantId, 'sale', today),
      repository.countPendingDeliveries(tenantId),
      repository.topProducts(tenantId, 5),
      repository.soldLines(tenantId, 'latest', 5),
      repository.soldLines(tenantId, 'highest', 5),
      repository.topCustomers(tenantId, `${today.slice(0, 7)}-01`, 4),
      repository.topCustomers(tenantId, `${today.slice(0, 4)}-01-01`, 4),
      repository.topCustomers(tenantId, '', 4),
      repository.soldByCategory(tenantId, today),
      repository.soldByCategory(tenantId, daysBefore(today, 6)),
    ]);
    const sum = (kind: SaleKind) => days.filter((d) => d.kind === kind).reduce((a, d) => a + d.net, 0);
    return {
      totals: { sale: sum('sale'), salesReturn: sum('sales-return') },
      days,
      hours,
      pendingDeliveries,
      topProducts,
      recent: { latest, highest },
      topCustomers: { month, year, all },
      categories: { today: todayCats, week: weekCats },
    };
  }

  /** Money left unpaid has to be written on someone's account, and a customer may not pass their credit limit. */
  private checkCredit(kind: SaleKind, customer: ClientDto | null, due: number) {
    if (!customer) throw new BadRequestError('needs_customer', 'An amount left due needs a customer. Choose one, or settle the full amount');
    if (kind !== 'sale') return;
    const owes = customer.balance + due;
    if (owes > customer.creditLimit) {
      throw new ConflictError('credit_limit', `${customer.name} would owe ${formatTaka(owes)} but the credit limit is ${formatTaka(customer.creditLimit)}`);
    }
  }

  private async billOrder(tenantId: string, orderId: string, clientId: string | null, tx: Executor): Promise<number> {
    const { repository } = this.deps;
    const order = await repository.findById(tenantId, orderId, tx);
    if (!order || order.kind !== 'sales-order' || order.clientId !== clientId) throw new BadRequestError('invalid_reference', "This is not this customer's order");
    if (!(await repository.moveStatus(tenantId, orderId, 'Pending', 'Billed', tx))) throw new ConflictError('order_closed', `${order.invoiceNo} is already billed`);
    return (await repository.linesOf(tenantId, [orderId], tx)).reduce((a, l) => a + l.qty, 0);
  }

  private async checkReference(tenantId: string, refId: string, clientId: string | null, tx: Executor) {
    const ref = await this.deps.repository.findById(tenantId, refId, tx);
    if (!ref || ref.kind !== 'sale' || ref.status === 'Hold' || ref.clientId !== clientId) throw new BadRequestError('invalid_reference', "This is not this customer's sale");
  }

  private async applyEffects(
    tenantId: string,
    e: {
      isReturn: boolean;
      invoiceNo: string;
      date: string;
      customerId: string | null;
      net: number;
      cash: number;
      lines: CreateSaleDto['lines'];
      items: Map<string, { nonCountStock: boolean }>;
    },
    tx: Executor,
  ) {
    const { stock, clients } = this.deps;
    await stock.record(
      tenantId,
      e.lines
        // A damaged piece that came back does not go on the shelf again, so a return counts only the good ones.
        .filter((l) => l.qty !== 0 && !e.items.get(l.productId)?.nonCountStock)
        .map((l) => ({
          productId: l.productId,
          quantity: e.isReturn ? l.qty : -l.qty,
          reason: e.isReturn ? ('sales-return' as const) : ('sale' as const),
          ref: e.invoiceNo,
        })),
      tx,
    );
    if (!e.customerId) return;
    const line = { clientId: e.customerId, date: e.date, ref: e.invoiceNo };
    await clients.record(
      tenantId,
      e.isReturn
        ? [{ ...line, kind: 'sale-return', amount: -e.net }, { ...line, kind: 'payment', amount: e.cash }]
        : [{ ...line, kind: 'sale', amount: e.net }, { ...line, kind: 'receipt', amount: -e.cash }],
      tx,
    );
  }
}
