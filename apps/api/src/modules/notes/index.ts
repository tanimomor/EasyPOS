import type { Database } from '../../db/client';
import { NoteController } from './note.controller';
import { DrizzleNoteRepository } from './note.repository';
import { NoteService } from './note.service';

export { noteRoutes } from './note.routes';
export { NoteService } from './note.service';

export const createNoteService = (deps: { db: Database }) => new NoteService({ repository: new DrizzleNoteRepository(deps.db) });
export const createNoteController = (service: NoteService) => new NoteController(service);
