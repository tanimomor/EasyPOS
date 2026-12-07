import type { CreateDiscountDto, PaginationQuery } from '@easypos/shared';
import type { RequestHandler } from 'express';
import type { DiscountService } from './discount.service';

export class DiscountController {
  constructor(private readonly service: DiscountService) {}

  nextRef: RequestHandler = async (req, res) => {
    res.json(await this.service.nextRef(req.tenantId!));
  };
  list: RequestHandler = async (req, res) => {
    res.json(await this.service.list(req.tenantId!, res.locals.query as PaginationQuery));
  };
  create: RequestHandler = async (req, res) => {
    res.status(201).json(await this.service.create(req.tenantId!, req.body as CreateDiscountDto));
  };
}
