import type { CouponListQuery, CreateCouponDto, CreateGiftCardDto, GiftCardListQuery, UpdateCouponDto, UpdateGiftCardDto } from '@easypos/shared';
import type { RequestHandler } from 'express';
import type { PromotionService } from './promotion.service';

const idOf = (locals: Record<string, unknown>) => (locals.params as { id: string }).id;

export class CouponController {
  constructor(private readonly service: PromotionService) {}
  list: RequestHandler = async (req, res) => res.json(await this.service.listCoupons(req.tenantId!, res.locals.query as CouponListQuery));
  create: RequestHandler = async (req, res) => res.status(201).json(await this.service.createCoupon(req.tenantId!, req.body as CreateCouponDto));
  update: RequestHandler = async (req, res) => res.json(await this.service.updateCoupon(req.tenantId!, idOf(res.locals), req.body as UpdateCouponDto));
}

export class GiftCardController {
  constructor(private readonly service: PromotionService) {}
  list: RequestHandler = async (req, res) => res.json(await this.service.listGiftCards(req.tenantId!, res.locals.query as GiftCardListQuery));
  create: RequestHandler = async (req, res) => res.status(201).json(await this.service.createGiftCard(req.tenantId!, req.body as CreateGiftCardDto));
  update: RequestHandler = async (req, res) => res.json(await this.service.updateGiftCard(req.tenantId!, idOf(res.locals), req.body as UpdateGiftCardDto));
}
