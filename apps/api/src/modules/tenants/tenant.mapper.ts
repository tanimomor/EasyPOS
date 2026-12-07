import type { TenantDto } from '@easypos/shared';
import type { TenantRow } from './tenant.repository';

export const toTenantDto = (row: TenantRow): TenantDto => ({
  id: row.id,
  code: row.code,
  name: row.name,
  status: row.status,
  createdAt: row.createdAt.toISOString(),
});
