import type { BillingListQuery, BillItemListQuery, BillSettingListQuery, CreateBillingDto, CreateBillItemDto, CreateBillSettingDto, UpdateBillItemDto } from '@easypos/shared';
import type { RequestHandler } from 'express';
import type { MonthlyBillService } from './monthly-bill.service';

const idOf = (locals: Record<string, unknown>) => (locals.params as { id: string }).id;

export class BillItemController {
  constructor(private readonly service: MonthlyBillService) {}
  list: RequestHandler = async (req, res) => res.json(await this.service.listItems(req.tenantId!, res.locals.query as BillItemListQuery));
  create: RequestHandler = async (req, res) => res.status(201).json(await this.service.createItem(req.tenantId!, req.auth!.userId, req.body as CreateBillItemDto));
  update: RequestHandler = async (req, res) => res.json(await this.service.updateItem(req.tenantId!, idOf(res.locals), req.body as UpdateBillItemDto));
}

export class BillingController {
  constructor(private readonly service: MonthlyBillService) {}
  list: RequestHandler = async (req, res) => res.json(await this.service.listBillings(req.tenantId!, res.locals.query as BillingListQuery));
  create: RequestHandler = async (req, res) => res.status(201).json(await this.service.createBilling(req.tenantId!, req.auth!.userId, req.body as CreateBillingDto));
}

export class BillSettingController {
  constructor(private readonly service: MonthlyBillService) {}
  list: RequestHandler = async (req, res) => res.json(await this.service.listSettings(req.tenantId!, res.locals.query as BillSettingListQuery));
  create: RequestHandler = async (req, res) => res.status(201).json(await this.service.createSetting(req.tenantId!, req.body as CreateBillSettingDto));
}
