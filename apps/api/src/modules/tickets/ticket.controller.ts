import type { CreateTicketDto, TicketListQuery, UpdateTicketDto } from '@easypos/shared';
import type { RequestHandler } from 'express';
import type { TicketService } from './ticket.service';

const idOf = (locals: Record<string, unknown>) => (locals.params as { id: string }).id;

export class TicketController {
  constructor(private readonly service: TicketService) {}

  list: RequestHandler = async (req, res) => {
    res.json(await this.service.list(req.tenantId!, res.locals.query as TicketListQuery));
  };
  create: RequestHandler = async (req, res) => {
    res.status(201).json(await this.service.create(req.tenantId!, req.auth!.userId, req.body as CreateTicketDto));
  };
  update: RequestHandler = async (req, res) => {
    res.json(await this.service.update(req.tenantId!, idOf(res.locals), req.body as UpdateTicketDto));
  };
}
