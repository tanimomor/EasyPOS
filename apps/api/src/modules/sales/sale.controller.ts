import type { CreateSaleDto, SaleKind, SaleListQuery } from '@easypos/shared';
import type { RequestHandler } from 'express';
import type { SaleService } from './sale.service';

const idOf = (locals: Record<string, unknown>) => (locals.params as { id: string }).id;

export class SaleController {
  constructor(private readonly service: SaleService) {}

  list: RequestHandler = async (req, res) => {
    res.json(await this.service.list(req.tenantId!, res.locals.query as SaleListQuery));
  };
  getById: RequestHandler = async (req, res) => {
    res.json(await this.service.getById(req.tenantId!, idOf(res.locals)));
  };
  nextInvoice: RequestHandler = async (req, res) => {
    res.json(await this.service.nextInvoice(req.tenantId!, (res.locals.query as { kind: SaleKind }).kind));
  };
  summary: RequestHandler = async (req, res) => {
    res.json(await this.service.summary(req.tenantId!));
  };
  create: RequestHandler = async (req, res) => {
    res.status(201).json(await this.service.create(req.tenantId!, req.auth!.userId, req.body as CreateSaleDto));
  };
  updateOrder: RequestHandler = async (req, res) => {
    res.json(await this.service.updateOrder(req.tenantId!, idOf(res.locals), req.body as CreateSaleDto));
  };
  resume: RequestHandler = async (req, res) => {
    res.json(await this.service.resume(req.tenantId!, idOf(res.locals)));
  };
  deliver: RequestHandler = async (req, res) => {
    res.json(await this.service.deliver(req.tenantId!, idOf(res.locals)));
  };
}
