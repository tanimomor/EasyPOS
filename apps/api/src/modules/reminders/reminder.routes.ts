import { createReminderSchema, reminderIdParams, reminderListQuerySchema, updateReminderSchema } from '@easypos/shared';
import { Router, type RequestHandler } from 'express';
import { authorize } from '../../middleware/authorize';
import { tenant } from '../../middleware/tenant';
import { validateBody, validateParams, validateQuery } from '../../middleware/validate';
import type { ReminderController } from './reminder.controller';

export function reminderRoutes({ controller, authenticate }: { controller: ReminderController; authenticate: RequestHandler }): Router {
  const router = Router();
  router.use(authenticate, tenant);
  const read = authorize('reminder.read');
  const write = authorize('reminder.write');

  router.get('/', read, validateQuery(reminderListQuerySchema), controller.list);
  router.post('/', write, validateBody(createReminderSchema), controller.create);
  router.patch('/:id', write, validateParams(reminderIdParams), validateBody(updateReminderSchema), controller.update);
  return router;
}
