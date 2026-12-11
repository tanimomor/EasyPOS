import type { CreateNoteDto, NoteListQuery, UpdateNoteDto } from '@easypos/shared';
import type { RequestHandler } from 'express';
import type { NoteService } from './note.service';

const idOf = (locals: Record<string, unknown>) => (locals.params as { id: string }).id;

export class NoteController {
  constructor(private readonly service: NoteService) {}

  list: RequestHandler = async (req, res) => {
    res.json(await this.service.list(req.tenantId!, res.locals.query as NoteListQuery));
  };
  create: RequestHandler = async (req, res) => {
    res.status(201).json(await this.service.create(req.tenantId!, req.body as CreateNoteDto));
  };
  update: RequestHandler = async (req, res) => {
    res.json(await this.service.update(req.tenantId!, idOf(res.locals), req.body as UpdateNoteDto));
  };
  remove: RequestHandler = async (req, res) => {
    await this.service.remove(req.tenantId!, idOf(res.locals));
    res.status(204).end();
  };
}
