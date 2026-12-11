import { createNoteSchema, noteIdParams, noteListQuerySchema, updateNoteSchema } from '@easypos/shared';
import { Router, type RequestHandler } from 'express';
import { authorize } from '../../middleware/authorize';
import { tenant } from '../../middleware/tenant';
import { validateBody, validateParams, validateQuery } from '../../middleware/validate';
import type { NoteController } from './note.controller';

export function noteRoutes({ controller, authenticate }: { controller: NoteController; authenticate: RequestHandler }): Router {
  const router = Router();
  router.use(authenticate, tenant);
  const read = authorize('note.read');
  const write = authorize('note.write');

  router.get('/', read, validateQuery(noteListQuerySchema), controller.list);
  router.post('/', write, validateBody(createNoteSchema), controller.create);
  router.patch('/:id', write, validateParams(noteIdParams), validateBody(updateNoteSchema), controller.update);
  router.delete('/:id', write, validateParams(noteIdParams), controller.remove);
  return router;
}
