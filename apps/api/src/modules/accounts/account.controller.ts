import type {
  AccountItemListQuery,
  CashAdjustmentListQuery,
  CashTransferListQuery,
  CreateAccountItemDto,
  CreateCashAdjustmentDto,
  CreateCashTransferDto,
  CreateItemWiseDto,
  CreateOtherBillDto,
  CreateVoucherDto,
  ItemWiseDirection,
  ItemWiseListQuery,
  OtherBillListQuery,
  UpdateAccountItemDto,
  VoucherDirection,
  VoucherListQuery,
} from '@easypos/shared';
import type { RequestHandler } from 'express';
import type { AccountService } from './account.service';

const idOf = (locals: Record<string, unknown>) => (locals.params as { id: string }).id;

export class AccountItemController {
  constructor(private readonly service: AccountService) {}
  list: RequestHandler = async (req, res) => res.json(await this.service.listItems(req.tenantId!, res.locals.query as AccountItemListQuery));
  create: RequestHandler = async (req, res) => res.status(201).json(await this.service.createItem(req.tenantId!, req.body as CreateAccountItemDto));
  update: RequestHandler = async (req, res) => res.json(await this.service.updateItem(req.tenantId!, idOf(res.locals), req.body as UpdateAccountItemDto));
  remove: RequestHandler = async (req, res) => {
    await this.service.removeItem(req.tenantId!, idOf(res.locals));
    res.status(204).end();
  };
}

/** One controller for each direction: the route says which. */
export class VoucherController {
  constructor(
    private readonly service: AccountService,
    private readonly direction: VoucherDirection,
  ) {}
  list: RequestHandler = async (req, res) => res.json(await this.service.listVouchers(req.tenantId!, this.direction, res.locals.query as VoucherListQuery));
  create: RequestHandler = async (req, res) => res.status(201).json(await this.service.createVoucher(req.tenantId!, req.auth!.userId, this.direction, req.body as CreateVoucherDto));
  remove: RequestHandler = async (req, res) => {
    await this.service.removeVoucher(req.tenantId!, this.direction, idOf(res.locals));
    res.status(204).end();
  };
}

export class ItemWiseController {
  constructor(
    private readonly service: AccountService,
    private readonly direction: ItemWiseDirection,
  ) {}
  list: RequestHandler = async (req, res) => res.json(await this.service.listItemWise(req.tenantId!, this.direction, res.locals.query as ItemWiseListQuery));
  create: RequestHandler = async (req, res) => res.status(201).json(await this.service.createItemWise(req.tenantId!, req.auth!.userId, this.direction, req.body as CreateItemWiseDto));
  remove: RequestHandler = async (req, res) => {
    await this.service.removeItemWise(req.tenantId!, this.direction, idOf(res.locals));
    res.status(204).end();
  };
}

export class OtherBillController {
  constructor(private readonly service: AccountService) {}
  list: RequestHandler = async (req, res) => res.json(await this.service.listOtherBills(req.tenantId!, res.locals.query as OtherBillListQuery));
  create: RequestHandler = async (req, res) => res.status(201).json(await this.service.createOtherBill(req.tenantId!, req.auth!.userId, req.body as CreateOtherBillDto));
}

export class CashTransferController {
  constructor(private readonly service: AccountService) {}
  list: RequestHandler = async (req, res) => res.json(await this.service.listCashTransfers(req.tenantId!, res.locals.query as CashTransferListQuery));
  create: RequestHandler = async (req, res) => res.status(201).json(await this.service.createCashTransfer(req.tenantId!, req.auth!.userId, req.body as CreateCashTransferDto));
  remove: RequestHandler = async (req, res) => {
    await this.service.removeCashTransfer(req.tenantId!, idOf(res.locals));
    res.status(204).end();
  };
}

export class CashAdjustmentController {
  constructor(private readonly service: AccountService) {}
  list: RequestHandler = async (req, res) => res.json(await this.service.listCashAdjustments(req.tenantId!, res.locals.query as CashAdjustmentListQuery));
  create: RequestHandler = async (req, res) => res.status(201).json(await this.service.createCashAdjustment(req.tenantId!, req.body as CreateCashAdjustmentDto));
  remove: RequestHandler = async (req, res) => {
    await this.service.removeCashAdjustment(req.tenantId!, idOf(res.locals));
    res.status(204).end();
  };
}
