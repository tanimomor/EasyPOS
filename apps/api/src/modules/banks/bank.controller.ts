import type { BankEntryDirection, BankEntryListQuery, BankListQuery, CreateBankDto, CreateBankEntryDto, UpdateBankDto } from '@easypos/shared';
import type { RequestHandler } from 'express';
import type { BankService } from './bank.service';

const idOf = (locals: Record<string, unknown>) => (locals.params as { id: string }).id;

export class BankAccountController {
  constructor(private readonly service: BankService) {}

  list: RequestHandler = async (req, res) => {
    res.json(await this.service.list(req.tenantId!, res.locals.query as BankListQuery));
  };
  create: RequestHandler = async (req, res) => {
    res.status(201).json(await this.service.create(req.tenantId!, req.auth!.userId, req.body as CreateBankDto));
  };
  update: RequestHandler = async (req, res) => {
    res.json(await this.service.update(req.tenantId!, idOf(res.locals), req.body as UpdateBankDto));
  };
}

/** One controller for each direction: the route says which. */
export class BankEntryController {
  constructor(
    private readonly service: BankService,
    private readonly direction: BankEntryDirection,
  ) {}

  list: RequestHandler = async (req, res) => {
    res.json(await this.service.listEntries(req.tenantId!, this.direction, res.locals.query as BankEntryListQuery));
  };
  nextInvoice: RequestHandler = async (req, res) => {
    res.json(await this.service.nextEntryInvoice(req.tenantId!, this.direction));
  };
  create: RequestHandler = async (req, res) => {
    res.status(201).json(await this.service.createEntry(req.tenantId!, req.auth!.userId, this.direction, req.body as CreateBankEntryDto));
  };
}
