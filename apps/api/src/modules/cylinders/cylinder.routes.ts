import { createCylinderTestSchema, cylinderSetupSchema, cylinderTestIdParams, cylinderTestListQuerySchema } from '@easypos/shared';
import { Router, type RequestHandler } from 'express';
import { authorize } from '../../middleware/authorize';
import { tenant } from '../../middleware/tenant';
import { validateBody, validateParams, validateQuery } from '../../middleware/validate';
import type { CylinderSetupController, CylinderTestController } from './cylinder.controller';

const read = () => authorize('vehicle.read');
const write = () => authorize('vehicle.write');

export function cylinderSetupRoutes({ controller, authenticate }: { controller: CylinderSetupController; authenticate: RequestHandler }): Router {
  const router = Router();
  router.use(authenticate, tenant);
  router.get('/', read(), controller.get);
  router.put('/', write(), validateBody(cylinderSetupSchema), controller.save);
  return router;
}

export function cylinderTestRoutes({ controller, authenticate }: { controller: CylinderTestController; authenticate: RequestHandler }): Router {
  const router = Router();
  router.use(authenticate, tenant);
  router.get('/', read(), validateQuery(cylinderTestListQuerySchema), controller.list);
  router.post('/', write(), validateBody(createCylinderTestSchema), controller.create);
  router.delete('/:id', write(), validateParams(cylinderTestIdParams), controller.remove);
  return router;
}
