import { cardListQuerySchema, clientListQuerySchema, createClientSchema, createMembershipCardSchema, roadSchema } from '@easypos/shared';
import { Router, type RequestHandler } from 'express';
import { z } from 'zod';
import { authorize } from '../../middleware/authorize';
import { tenant } from '../../middleware/tenant';
import { validateBody, validateParams, validateQuery } from '../../middleware/validate';
import type { ClientController } from './client.controller';

const idParams = z.object({ id: z.uuid() });

export function clientRoutes({ controller, authenticate }: { controller: ClientController; authenticate: RequestHandler }): Router {
  const router = Router();
  router.use(authenticate, tenant);
  const read = authorize('customer.read');
  const write = authorize('customer.write');

  router.get('/', read, validateQuery(clientListQuerySchema), controller.list);
  router.post('/', write, validateBody(createClientSchema), controller.create);
  router.get('/next-code', read, controller.nextCode);
  router.get('/stats', read, controller.stats);
  router.get('/roads', read, controller.listRoads);
  router.post('/roads', write, validateBody(roadSchema), controller.createRoad);
  router.patch('/roads/:id', write, validateParams(idParams), validateBody(roadSchema), controller.renameRoad);
  router.delete('/roads/:id', write, validateParams(idParams), controller.removeRoad);
  router.get('/cards', read, validateQuery(cardListQuerySchema), controller.listCards);
  router.get('/cards/next-no', read, controller.nextCardNo);
  router.post('/cards', write, validateBody(createMembershipCardSchema), controller.createCard);
  router.get('/:id', read, validateParams(idParams), controller.getById);
  return router;
}
