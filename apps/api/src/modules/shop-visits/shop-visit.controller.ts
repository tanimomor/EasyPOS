import type { CreateShopVisitDto, ShopVisitListQuery, UpdateShopVisitDto } from '@easypos/shared';
import type { RequestHandler } from 'express';
import type { ShopVisitService } from './shop-visit.service';

const idOf = (locals: Record<string, unknown>) => (locals.params as { id: string }).id;

export class ShopVisitController {
  constructor(private readonly service: ShopVisitService) {}

  list: RequestHandler = async (req, res) => {
    res.json(await this.service.list(req.tenantId!, res.locals.query as ShopVisitListQuery));
  };
  create: RequestHandler = async (req, res) => {
    res.status(201).json(await this.service.create(req.tenantId!, req.auth!.userId, req.body as CreateShopVisitDto));
  };
  update: RequestHandler = async (req, res) => {
    res.json(await this.service.update(req.tenantId!, idOf(res.locals), req.body as UpdateShopVisitDto));
  };
  remove: RequestHandler = async (req, res) => {
    await this.service.remove(req.tenantId!, idOf(res.locals));
    res.status(204).end();
  };
}
