import { couponIdParams, couponListQuerySchema, createCouponSchema, createGiftCardSchema, giftCardIdParams, giftCardListQuerySchema, updateCouponSchema, updateGiftCardSchema } from '@easypos/shared';
import { Router, type RequestHandler } from 'express';
import { authorize } from '../../middleware/authorize';
import { tenant } from '../../middleware/tenant';
import { validateBody, validateParams, validateQuery } from '../../middleware/validate';
import type { CouponController, GiftCardController } from './promotion.controller';

export function couponRoutes({ controller, authenticate }: { controller: CouponController; authenticate: RequestHandler }): Router {
  const router = Router();
  router.use(authenticate, tenant);
  const read = authorize('product.read');
  const write = authorize('product.write');
  router.get('/', read, validateQuery(couponListQuerySchema), controller.list);
  router.post('/', write, validateBody(createCouponSchema), controller.create);
  router.patch('/:id', write, validateParams(couponIdParams), validateBody(updateCouponSchema), controller.update);
  return router;
}

export function giftCardRoutes({ controller, authenticate }: { controller: GiftCardController; authenticate: RequestHandler }): Router {
  const router = Router();
  router.use(authenticate, tenant);
  const read = authorize('product.read');
  const write = authorize('product.write');
  router.get('/', read, validateQuery(giftCardListQuerySchema), controller.list);
  router.post('/', write, validateBody(createGiftCardSchema), controller.create);
  router.patch('/:id', write, validateParams(giftCardIdParams), validateBody(updateGiftCardSchema), controller.update);
  return router;
}
