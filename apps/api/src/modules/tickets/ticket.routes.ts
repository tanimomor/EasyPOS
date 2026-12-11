import { createTicketSchema, ticketIdParams, ticketListQuerySchema, updateTicketSchema } from '@easypos/shared';
import { Router, type RequestHandler } from 'express';
import { authorize } from '../../middleware/authorize';
import { tenant } from '../../middleware/tenant';
import { validateBody, validateParams, validateQuery } from '../../middleware/validate';
import type { TicketController } from './ticket.controller';

export function ticketRoutes({ controller, authenticate }: { controller: TicketController; authenticate: RequestHandler }): Router {
  const router = Router();
  router.use(authenticate, tenant);
  const read = authorize('ticket.read');
  const write = authorize('ticket.write');

  router.get('/', read, validateQuery(ticketListQuerySchema), controller.list);
  router.post('/', write, validateBody(createTicketSchema), controller.create);
  router.patch('/:id', write, validateParams(ticketIdParams), validateBody(updateTicketSchema), controller.update);
  return router;
}
