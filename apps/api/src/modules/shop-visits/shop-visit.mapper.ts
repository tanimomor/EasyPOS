import type { ShopVisitDto } from '@easypos/shared';
import type { ShopVisitRow } from './shop-visit.repository';

export const toShopVisitDto = (row: ShopVisitRow): ShopVisitDto => ({
  id: row.id,
  visitDate: row.visitDate,
  clientType: row.clientType,
  clientCode: row.clientCode,
  name: row.name,
  mobile: row.mobile,
  address: row.address,
  visitedBy: row.visitedBy,
  followUp: row.followUp,
  purpose: row.purpose,
  remarks: row.remarks,
  entry: row.entryBy,
  createdAt: row.createdAt.toISOString(),
});
