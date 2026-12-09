import type { ClientMoneyDirection, ClientMoneyListQuery, CreateClientMoneyDto } from '@easypos/shared';
import type { RequestHandler } from 'express';
import type { ClientMoneyService } from './client-money.service';

/** One controller for both directions: the route says which. */
export class ClientMoneyController {
  constructor(private readonly service: ClientMoneyService, private readonly direction: ClientMoneyDirection) {}

  list: RequestHandler = async (req, res) => {
    res.json(await this.service.list(req.tenantId!, this.direction, res.locals.query as ClientMoneyListQuery));
  };
  nextInvoice: RequestHandler = async (req, res) => {
    res.json(await this.service.nextInvoice(req.tenantId!, this.direction));
  };
  create: RequestHandler = async (req, res) => {
    res.status(201).json(await this.service.create(req.tenantId!, req.auth!.userId, this.direction, req.body as CreateClientMoneyDto));
  };
}
