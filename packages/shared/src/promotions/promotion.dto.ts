import { z } from 'zod';
import { idSchema } from '../common/ids';
import { paginationQuerySchema } from '../common/pagination.dto';
import { priceSchema } from '../products/product.dto';
import { dateSchema } from '../clients/client.dto';

export const COUPON_TYPES = ['Percent', 'Fixed'] as const;

const couponPlain = {
  name: z.string().trim().min(1, 'Coupon Name is required').max(160),
  code: z.string().trim().min(1, 'Coupon Code is required').max(40),
  type: z.enum(COUPON_TYPES),
  /** A percent (0-100) when the type is Percent, otherwise whole poisha. */
  discount: z.number().int().min(1, 'Discount must be more than zero'),
  usageLimit: z.number().int().min(1).nullable(),
  start: dateSchema,
  end: dateSchema,
  description: z.string().trim().max(300),
  active: z.boolean(),
};
export const createCouponSchema = z
  .object({ ...couponPlain, type: couponPlain.type.default('Percent'), usageLimit: couponPlain.usageLimit.default(null), description: couponPlain.description.default(''), active: couponPlain.active.default(true) })
  .refine((d) => d.type !== 'Percent' || d.discount <= 100, { path: ['discount'], message: 'A percent discount cannot be more than 100' })
  .refine((d) => d.end >= d.start, { path: ['end'], message: 'End Date must be after the Start Date' });
export type CreateCouponDto = z.infer<typeof createCouponSchema>;
export const updateCouponSchema = z.object(couponPlain).partial();
export type UpdateCouponDto = z.infer<typeof updateCouponSchema>;

export interface CouponDto extends CreateCouponDto {
  id: string;
  used: number;
  createdAt: string;
}
export const couponListQuerySchema = paginationQuerySchema.extend({ search: z.string().trim().max(100).optional() });
export type CouponListQuery = z.infer<typeof couponListQuerySchema>;
export const couponIdParams = z.object({ id: idSchema });

const giftCardPlain = {
  cardNo: z.string().trim().min(1, 'Gift Card Number is required').max(40),
  customer: z.string().trim().min(1, 'Customer is required').max(160),
  issued: dateSchema,
  expiry: dateSchema,
  amount: priceSchema.refine((n) => n > 0, 'Amount must be more than zero'),
  active: z.boolean(),
};
export const createGiftCardSchema = z.object({ ...giftCardPlain, active: giftCardPlain.active.default(true) });
export type CreateGiftCardDto = z.infer<typeof createGiftCardSchema>;
export const updateGiftCardSchema = z.object(giftCardPlain).partial();
export type UpdateGiftCardDto = z.infer<typeof updateGiftCardSchema>;

export interface GiftCardDto extends CreateGiftCardDto {
  id: string;
  createdAt: string;
}
export const giftCardListQuerySchema = paginationQuerySchema.extend({ search: z.string().trim().max(100).optional() });
export type GiftCardListQuery = z.infer<typeof giftCardListQuerySchema>;
export const giftCardIdParams = z.object({ id: idSchema });
