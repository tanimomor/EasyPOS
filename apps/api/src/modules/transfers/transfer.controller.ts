import type { CreateTransferDto, TransferListQuery } from '@easypos/shared';
import type { RequestHandler } from 'express';
import type { TransferService } from './transfer.service';

export class TransferController {
  constructor(private readonly service: TransferService) {}

  list: RequestHandler = async (req, res) => {
    res.json(await this.service.list(req.tenantId!, res.locals.query as TransferListQuery));
  };
  nextInvoice: RequestHandler = async (req, res) => {
    res.json(await this.service.nextInvoice(req.tenantId!));
  };
  create: RequestHandler = async (req, res) => {
    res.status(201).json(await this.service.create(req.tenantId!, req.auth!.userId, req.body as CreateTransferDto));
  };
}
