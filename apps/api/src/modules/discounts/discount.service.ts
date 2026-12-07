import type { CreateDiscountDto, DiscountDto, NextInvoiceDto, Page, PaginationQuery } from '@easypos/shared';
import { shopDate, type Clock } from '../../lib/clock';
import { offsetOf, toPage } from '../../lib/pagination';
import type { ProductService } from '../products';
import { toDiscountDto } from './discount.mapper';
import type { DiscountRepository } from './discount.repository';

/** "DI-202612.7.1" */
const refOf = (date: string, seq: number) => `DI-${date.slice(0, 7).replace('-', '')}.${seq}.1`;

export class DiscountService {
  constructor(
    private readonly repository: DiscountRepository,
    private readonly products: ProductService,
    private readonly clock: Clock,
  ) {}

  async nextRef(tenantId: string): Promise<NextInvoiceDto> {
    return { invoiceNo: refOf(shopDate(this.clock.now()), (await this.repository.count(tenantId)) + 1) };
  }

  async list(tenantId: string, q: PaginationQuery): Promise<Page<DiscountDto>> {
    const { rows, total } = await this.repository.list(tenantId, q.limit, offsetOf(q.page, q.limit));
    return toPage(rows.map(toDiscountDto), total, q.page, q.limit);
  }

  /** The amount is worked out here from the retail price, not taken from the screen. */
  async create(tenantId: string, input: CreateDiscountDto): Promise<DiscountDto> {
    const product = await this.products.getById(tenantId, input.productId);
    const percentHundredths = Math.round(input.percent * 100);
    const amount = Math.round((product.salesPrice * percentHundredths) / 10_000);
    const seq = (await this.repository.count(tenantId)) + 1;
    const row = await this.repository.create(tenantId, {
      refNo: refOf(shopDate(this.clock.now()), seq),
      fromDate: input.fromDate,
      toDate: input.toDate,
      type: input.type,
      productId: input.productId,
      percentHundredths,
      amount,
    });
    return toDiscountDto(row);
  }
}
