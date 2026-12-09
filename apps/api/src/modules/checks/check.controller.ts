import type { CheckEntryDirection, CheckEntryListQuery, CreateCheckEntryDto, CreatePendingCheckDto, PendingCheckListQuery, UpdateCheckEntryDto, UpdatePendingCheckDto } from '@easypos/shared';
import type { RequestHandler } from 'express';
import type { CheckService } from './check.service';

const idOf = (locals: Record<string, unknown>) => (locals.params as { id: string }).id;

export class PendingCheckController {
  constructor(private readonly service: CheckService) {}

  list: RequestHandler = async (req, res) => {
    res.json(await this.service.list(req.tenantId!, res.locals.query as PendingCheckListQuery));
  };
  create: RequestHandler = async (req, res) => {
    res.status(201).json(await this.service.create(req.tenantId!, req.auth!.userId, req.body as CreatePendingCheckDto));
  };
  update: RequestHandler = async (req, res) => {
    res.json(await this.service.update(req.tenantId!, idOf(res.locals), req.body as UpdatePendingCheckDto));
  };
  remove: RequestHandler = async (req, res) => {
    await this.service.remove(req.tenantId!, idOf(res.locals));
    res.status(204).end();
  };
}

/** One controller for each direction: the route says which. */
export class CheckEntryController {
  constructor(
    private readonly service: CheckService,
    private readonly direction: CheckEntryDirection,
  ) {}

  list: RequestHandler = async (req, res) => {
    res.json(await this.service.listEntries(req.tenantId!, this.direction, res.locals.query as CheckEntryListQuery));
  };
  create: RequestHandler = async (req, res) => {
    res.status(201).json(await this.service.createEntry(req.tenantId!, req.auth!.userId, this.direction, req.body as CreateCheckEntryDto));
  };
  update: RequestHandler = async (req, res) => {
    res.json(await this.service.updateEntry(req.tenantId!, idOf(res.locals), req.body as UpdateCheckEntryDto));
  };
}
