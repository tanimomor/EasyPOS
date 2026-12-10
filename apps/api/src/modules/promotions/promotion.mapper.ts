import type { CouponDto, GiftCardDto } from '@easypos/shared';
import type { CouponRow } from './coupon.repository';
import type { GiftCardRow } from './gift-card.repository';

export const toCouponDto = (row: CouponRow): CouponDto => ({
  id: row.id,
  name: row.name,
  code: row.code,
  type: row.type,
  discount: row.discount,
  usageLimit: row.usageLimit,
  used: row.used,
  start: row.start,
  end: row.end,
  description: row.description,
  active: row.active,
  createdAt: row.createdAt.toISOString(),
});

export const toGiftCardDto = (row: GiftCardRow): GiftCardDto => ({
  id: row.id,
  cardNo: row.cardNo,
  customer: row.customer,
  issued: row.issued,
  expiry: row.expiry,
  amount: row.amount,
  active: row.active,
  createdAt: row.createdAt.toISOString(),
});
