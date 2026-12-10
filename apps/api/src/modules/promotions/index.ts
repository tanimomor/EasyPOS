import type { Database } from '../../db/client';
import { DrizzleCouponRepository } from './coupon.repository';
import { DrizzleGiftCardRepository } from './gift-card.repository';
import { CouponController, GiftCardController } from './promotion.controller';
import { PromotionService } from './promotion.service';

export { couponRoutes, giftCardRoutes } from './promotion.routes';
export { PromotionService } from './promotion.service';

export const createPromotionService = (db: Database) => new PromotionService({ coupons: new DrizzleCouponRepository(db), giftCards: new DrizzleGiftCardRepository(db) });
export const createCouponController = (service: PromotionService) => new CouponController(service);
export const createGiftCardController = (service: PromotionService) => new GiftCardController(service);
