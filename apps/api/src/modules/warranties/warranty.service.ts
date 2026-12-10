import type { CreateWarrantyBatchDto, Page, UpdateWarrantyDto, WarrantyDto, WarrantyListQuery } from '@easypos/shared';
import type { Database } from '../../db/client';
import { withTransaction } from '../../db/transaction';
import { shopDate, type Clock } from '../../lib/clock';
import { NotFoundError } from '../../lib/errors';
import { offsetOf, toPage } from '../../lib/pagination';
import type { ProductService } from '../products';
import { toWarrantyDto } from './warranty.mapper';
import type { WarrantyRepository } from './warranty.repository';

export interface WarrantyServiceDeps {
  db: Database;
  repository: WarrantyRepository;
  products: ProductService;
  clock: Clock;
}

export class WarrantyService {
  constructor(private readonly deps: WarrantyServiceDeps) {}

  async list(tenantId: string, q: WarrantyListQuery): Promise<Page<WarrantyDto>> {
    const { repository, products } = this.deps;
    const { page, limit, ...filter } = q;
    const { rows, total } = await repository.list(tenantId, { ...filter, limit, offset: offsetOf(page, limit) });
    const items = await products.snapshots(tenantId, rows.map((r) => r.productId));
    const dtos = rows.map((r) => {
      const item = items.get(r.productId);
      return toWarrantyDto(r, item?.code ?? '', item?.name ?? '');
    });
    return toPage(dtos, total, page, limit);
  }

  /** One batch received together shares one warranty ID, made here. */
  async createBatch(tenantId: string, input: CreateWarrantyBatchDto): Promise<WarrantyDto[]> {
    const { db, repository, products, clock } = this.deps;
    const items = await products.snapshots(
      tenantId,
      input.items.map((i) => i.productId),
    );
    for (const i of input.items) if (!items.get(i.productId)) throw new NotFoundError('Item');
    const date = shopDate(clock.now());
    return withTransaction(db, async (tx) => {
      const seq = await repository.nextSeq(tenantId, tx);
      const wid = `W-${date.slice(0, 7).replace('-', '')}.${seq}`;
      const rows = await Promise.all(
        input.items.map((i) =>
          repository.create(
            tenantId,
            { seq, wid, date, clientCode: input.clientCode, customer: input.customer, mobile: input.mobile, address: input.address, productId: i.productId, serial: i.serial, problem: i.problem, status: 'Pending', total: input.total, paid: input.paid },
            tx,
          ),
        ),
      );
      return rows.map((row) => {
        const item = items.get(row.productId);
        return toWarrantyDto(row, item?.code ?? '', item?.name ?? '');
      });
    });
  }

  async update(tenantId: string, id: string, input: UpdateWarrantyDto): Promise<WarrantyDto> {
    const { repository, products } = this.deps;
    const row = await repository.update(tenantId, id, input);
    if (!row) throw new NotFoundError('Warranty');
    const item = (await products.snapshots(tenantId, [row.productId])).get(row.productId);
    return toWarrantyDto(row, item?.code ?? '', item?.name ?? '');
  }
}
