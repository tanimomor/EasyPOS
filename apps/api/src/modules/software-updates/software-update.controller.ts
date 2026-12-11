import type { RequestHandler } from 'express';
import type { SoftwareUpdateService } from './software-update.service';

const idOf = (locals: Record<string, unknown>) => (locals.params as { id: string }).id;

export class SoftwareUpdateController {
  constructor(private readonly service: SoftwareUpdateService) {}

  list: RequestHandler = async (req, res) => {
    res.json(await this.service.list(req.tenantId!));
  };
  summary: RequestHandler = async (req, res) => {
    res.json(await this.service.summary(req.tenantId!));
  };
  markRead: RequestHandler = async (req, res) => {
    await this.service.markRead(req.tenantId!, idOf(res.locals));
    res.status(204).end();
  };
  markAllRead: RequestHandler = async (req, res) => {
    await this.service.markAllRead(req.tenantId!);
    res.status(204).end();
  };
}
