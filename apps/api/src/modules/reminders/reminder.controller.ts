import type { CreateReminderDto, ReminderListQuery, UpdateReminderDto } from '@easypos/shared';
import type { RequestHandler } from 'express';
import type { ReminderService } from './reminder.service';

const idOf = (locals: Record<string, unknown>) => (locals.params as { id: string }).id;

export class ReminderController {
  constructor(private readonly service: ReminderService) {}

  list: RequestHandler = async (req, res) => {
    res.json(await this.service.list(req.tenantId!, res.locals.query as ReminderListQuery));
  };
  create: RequestHandler = async (req, res) => {
    res.status(201).json(await this.service.create(req.tenantId!, req.auth!.userId, req.body as CreateReminderDto));
  };
  update: RequestHandler = async (req, res) => {
    res.json(await this.service.update(req.tenantId!, idOf(res.locals), req.body as UpdateReminderDto));
  };
}
