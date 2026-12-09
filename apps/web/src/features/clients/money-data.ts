import type { CreateShopVisitDto, ShopVisitDto, UpdateShopVisitDto } from '@easypos/shared';
import { createApiCollection } from '@/shared/lib/api-collection';
import { shopVisitsApi } from './clients-api';

/** Client Payment, Client Receive and Shop Visit all use the API. */

export type ShopVisit = ShopVisitDto;
export const shopVisits = createApiCollection<ShopVisit>('shop-visits', {
  list: shopVisitsApi.list,
  create: (row) => shopVisitsApi.create(row as CreateShopVisitDto),
  update: (id, patch) => shopVisitsApi.update(id, patch as UpdateShopVisitDto),
  remove: shopVisitsApi.remove,
});

export const MONEY_PAY_MODES = ['Cash', 'Bank', 'bKash', 'Nagad', 'Rocket'];
