import type { CreatePurchaseDto, PurchaseKind, PurchaseListQuery } from '@easypos/shared';
import type { RequestHandler } from 'express';
import type { PurchaseService } from './purchase.service';

export class PurchaseController {
  constructor(private readonly service: PurchaseService) {}

  list: RequestHandler = async (req, res) => {
    res.json(await this.service.list(req.tenantId!, res.locals.query as PurchaseListQuery));
  };
  getById: RequestHandler = async (req, res) => {
    res.json(await this.service.getById(req.tenantId!, (res.locals.params as { id: string }).id));
  };
  nextInvoice: RequestHandler = async (req, res) => {
    res.json(await this.service.nextInvoice(req.tenantId!, (res.locals.query as { kind: PurchaseKind }).kind));
  };
  summary: RequestHandler = async (req, res) => {
    res.json(await this.service.summary(req.tenantId!));
  };
  create: RequestHandler = async (req, res) => {
    res.status(201).json(await this.service.create(req.tenantId!, req.auth!.userId, req.body as CreatePurchaseDto));
  };
}
