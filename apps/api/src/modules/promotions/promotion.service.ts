import type { CouponDto, CouponListQuery, CreateCouponDto, CreateGiftCardDto, GiftCardDto, GiftCardListQuery, Page, UpdateCouponDto, UpdateGiftCardDto } from '@easypos/shared';
import { ConflictError, NotFoundError } from '../../lib/errors';
import { offsetOf, toPage } from '../../lib/pagination';
import type { CouponRepository } from './coupon.repository';
import type { GiftCardRepository } from './gift-card.repository';
import { toCouponDto, toGiftCardDto } from './promotion.mapper';

export interface PromotionServiceDeps {
  coupons: CouponRepository;
  giftCards: GiftCardRepository;
}

export class PromotionService {
  constructor(private readonly deps: PromotionServiceDeps) {}

  async listCoupons(tenantId: string, q: CouponListQuery): Promise<Page<CouponDto>> {
    const { page, limit, ...filter } = q;
    const { rows, total } = await this.deps.coupons.list(tenantId, { ...filter, limit, offset: offsetOf(page, limit) });
    return toPage(rows.map(toCouponDto), total, page, limit);
  }

  async createCoupon(tenantId: string, input: CreateCouponDto): Promise<CouponDto> {
    const row = await this.deps.coupons.create(tenantId, input);
    if (!row) throw new ConflictError('code_taken', `The code ${input.code} is already used by another coupon`);
    return toCouponDto(row);
  }

  async updateCoupon(tenantId: string, id: string, input: UpdateCouponDto): Promise<CouponDto> {
    const row = await this.deps.coupons.update(tenantId, id, input);
    if (!row) throw new NotFoundError('Coupon');
    return toCouponDto(row);
  }

  async listGiftCards(tenantId: string, q: GiftCardListQuery): Promise<Page<GiftCardDto>> {
    const { page, limit, ...filter } = q;
    const { rows, total } = await this.deps.giftCards.list(tenantId, { ...filter, limit, offset: offsetOf(page, limit) });
    return toPage(rows.map(toGiftCardDto), total, page, limit);
  }

  async createGiftCard(tenantId: string, input: CreateGiftCardDto): Promise<GiftCardDto> {
    const row = await this.deps.giftCards.create(tenantId, input);
    if (!row) throw new ConflictError('card_no_taken', `The gift card ${input.cardNo} already exists`);
    return toGiftCardDto(row);
  }

  async updateGiftCard(tenantId: string, id: string, input: UpdateGiftCardDto): Promise<GiftCardDto> {
    const row = await this.deps.giftCards.update(tenantId, id, input);
    if (!row) throw new NotFoundError('Gift card');
    return toGiftCardDto(row);
  }
}
