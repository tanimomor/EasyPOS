import { changeCodeSchema, createProductSchema, productListQuerySchema, searchPageQuerySchema, updateProductSchema } from '@easypos/shared';
import { Router, type RequestHandler } from 'express';
import { z } from 'zod';
import { authorize } from '../../middleware/authorize';
import { tenant } from '../../middleware/tenant';
import { validateBody, validateParams, validateQuery } from '../../middleware/validate';
import type { ProductController } from './product.controller';

const idParams = z.object({ id: z.uuid() });
const codeParams = z.object({ code: z.string().trim().min(1).max(64) });

export function productRoutes({ controller, authenticate }: { controller: ProductController; authenticate: RequestHandler }): Router {
  const router = Router();
  router.use(authenticate, tenant);
  const read = authorize('product.read');
  const write = authorize('product.write');
  // Fixed paths come before `/:id`, so they are not taken for an id.
  router.get('/', read, validateQuery(productListQuerySchema), controller.list);
  router.get('/next-code', read, controller.nextCode);
  router.get('/stats', read, controller.stats);
  router.get('/barcode-changes', read, validateQuery(searchPageQuerySchema), controller.listChanges);
  router.get('/by-code/:code', read, validateParams(codeParams), controller.byCode);
  router.post('/', write, validateBody(createProductSchema), controller.create);
  router.get('/:id', read, validateParams(idParams), controller.get);
  router.patch('/:id', write, validateParams(idParams), validateBody(updateProductSchema), controller.update);
  router.post('/:id/change-code', write, validateParams(idParams), validateBody(changeCodeSchema), controller.changeCode);
  return router;
}
