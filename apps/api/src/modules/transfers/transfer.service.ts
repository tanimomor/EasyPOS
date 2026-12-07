import type { CreateTransferDto, NextInvoiceDto, TransferDto } from '@easypos/shared';
import type { Database } from '../../db/client';
import { withTransaction } from '../../db/transaction';
import { shopDate, type Clock } from '../../lib/clock';
import { BadRequestError } from '../../lib/errors';
import type { ProductService } from '../products';
import type { StockService } from '../stock';
import type { UserService } from '../users';
import { toTransferDto } from './transfer.mapper';
import type { TransferRepository } from './transfer.repository';

export interface TransferServiceDeps {
  db: Database;
  repository: TransferRepository;
  products: ProductService;
  stock: StockService;
  users: UserService;
  clock: Clock;
}

/** "T-202612.17.1": T, the month, the running number of this shop's transfers. */
const invoiceOf = (date: string, seq: number) => `T-${date.slice(0, 7).replace('-', '')}.${seq}.1`;

export class TransferService {
  constructor(private readonly deps: TransferServiceDeps) {}

  async nextInvoice(tenantId: string): Promise<NextInvoiceDto> {
    const { repository, clock } = this.deps;
    return { invoiceNo: invoiceOf(shopDate(clock.now()), (await repository.count(tenantId)) + 1) };
  }

  /**
   * Saves the transfer and its two stock lines (the first item goes out, the second comes in) together.
   * Stock may go below zero, as it can on the counter when a sale is entered before the purchase.
   */
  async create(tenantId: string, actorId: string, input: CreateTransferDto): Promise<TransferDto> {
    const { db, repository, products, stock, users, clock } = this.deps;
    if (input.fromProductId === input.toProductId) throw new BadRequestError('same_item', 'Choose two different items');
    // Both must be this shop's items; a missing one is a 404 from the product service.
    await Promise.all([products.getById(tenantId, input.fromProductId), products.getById(tenantId, input.toProductId)]);
    const actor = await users.getById(tenantId, actorId);
    const date = shopDate(clock.now());

    return withTransaction(db, async (tx) => {
      const invoiceNo = invoiceOf(date, (await repository.count(tenantId, tx)) + 1);
      const row = await repository.create(tenantId, { ...input, invoiceNo, date, entryBy: actor?.name ?? 'Unknown' }, tx);
      await stock.record(
        tenantId,
        [
          { productId: input.fromProductId, quantity: -input.outQty, reason: 'transfer-out', ref: invoiceNo },
          { productId: input.toProductId, quantity: input.inQty, reason: 'transfer-in', ref: invoiceNo },
        ],
        tx,
      );
      return toTransferDto(row);
    });
  }
}
