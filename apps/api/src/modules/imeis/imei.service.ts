import type { ImeiDto, Page, SearchPageQuery } from '@easypos/shared';
import { ConflictError, NotFoundError } from '../../lib/errors';
import { offsetOf, toPage } from '../../lib/pagination';
import type { ProductService } from '../products';
import { toImeiDto } from './imei.mapper';
import type { ImeiRepository, ImeiRow, NewImei } from './imei.repository';

export class ImeiService {
  constructor(
    private readonly repository: ImeiRepository,
    private readonly products: ProductService,
  ) {}

  async list(tenantId: string, q: SearchPageQuery): Promise<Page<ImeiDto>> {
    const { rows, total } = await this.repository.list(tenantId, q.search, q.limit, offsetOf(q.page, q.limit));
    return toPage(await this.withCodes(tenantId, rows), total, q.page, q.limit);
  }

  /** Changes a serial number. The new one may not belong to another piece. */
  async changeSerial(tenantId: string, id: string, serial: string): Promise<ImeiDto> {
    const current = await this.repository.findById(tenantId, id);
    if (!current) throw new NotFoundError('IMEI');
    const other = await this.repository.findBySerial(tenantId, serial);
    if (other && other.id !== id) throw new ConflictError('serial_taken', `The IMEI ${serial} already exists`);
    const row = await this.repository.setSerial(tenantId, id, serial);
    if (!row) throw new NotFoundError('IMEI');
    return (await this.withCodes(tenantId, [row]))[0]!;
  }

  /** Called by purchases when they come (an item received with its serial numbers). */
  async register(tenantId: string, data: NewImei): Promise<ImeiDto> {
    if (await this.repository.findBySerial(tenantId, data.serial)) throw new ConflictError('serial_taken', `The IMEI ${data.serial} already exists`);
    const row = await this.repository.create(tenantId, data);
    return (await this.withCodes(tenantId, [row]))[0]!;
  }

  private async withCodes(tenantId: string, rows: ImeiRow[]): Promise<ImeiDto[]> {
    const codes = await this.products.codesByIds(tenantId, rows.map((r) => r.productId));
    return rows.map((r) => toImeiDto(r, codes.get(r.productId) ?? ''));
  }
}
