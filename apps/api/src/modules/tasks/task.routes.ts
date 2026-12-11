import { createTaskSchema, taskIdParams, taskListQuerySchema, updateTaskSchema } from '@easypos/shared';
import { Router, type RequestHandler } from 'express';
import { authorize } from '../../middleware/authorize';
import { tenant } from '../../middleware/tenant';
import { validateBody, validateParams, validateQuery } from '../../middleware/validate';
import type { TaskController } from './task.controller';

export function taskRoutes({ controller, authenticate }: { controller: TaskController; authenticate: RequestHandler }): Router {
  const router = Router();
  router.use(authenticate, tenant);
  const read = authorize('task.read');
  const write = authorize('task.write');

  router.get('/', read, validateQuery(taskListQuerySchema), controller.list);
  router.post('/', write, validateBody(createTaskSchema), controller.create);
  router.patch('/:id', write, validateParams(taskIdParams), validateBody(updateTaskSchema), controller.update);
  return router;
}
