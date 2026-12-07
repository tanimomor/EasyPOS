import type { TenantDto } from '@easypos/shared';
import type { Executor } from '../../db/transaction';
import { ConflictError } from '../../lib/errors';
import { toTenantDto } from './tenant.mapper';
import type { NewTenant, TenantRepository } from './tenant.repository';

export class TenantService {
  constructor(private readonly repository: TenantRepository) {}

  async findByCode(code: string): Promise<TenantDto | null> {
    const row = await this.repository.findByCode(code);
    return row ? toTenantDto(row) : null;
  }

  async getById(id: string): Promise<TenantDto | null> {
    const row = await this.repository.findById(id);
    return row ? toTenantDto(row) : null;
  }

  async create(input: NewTenant, tx?: Executor): Promise<TenantDto> {
    if (await this.repository.findByCode(input.code, tx)) {
      throw new ConflictError('shop_code_taken', 'This shop code is already in use');
    }
    return toTenantDto(await this.repository.create(input, tx));
  }
}
