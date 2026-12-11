import { softwareUpdateIdParams } from '@easypos/shared';
import { Router, type RequestHandler } from 'express';
import { tenant } from '../../middleware/tenant';
import { validateParams } from '../../middleware/validate';
import type { SoftwareUpdateController } from './software-update.controller';

/** Every signed-in person may see and dismiss release notes, whatever their role. */
export function softwareUpdateRoutes({ controller, authenticate }: { controller: SoftwareUpdateController; authenticate: RequestHandler }): Router {
  const router = Router();
  router.use(authenticate, tenant);
  router.get('/', controller.list);
  router.get('/summary', controller.summary);
  router.post('/:id/read', validateParams(softwareUpdateIdParams), controller.markRead);
  router.post('/read-all', controller.markAllRead);
  return router;
}
