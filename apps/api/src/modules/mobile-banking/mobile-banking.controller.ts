import type { CreateMbEntryDto, CreateMbPersonDto, CreateMbServiceDto, MbEntryListQuery, MbPersonListQuery, MbSettingsDto, UpdateMbServiceDto } from '@easypos/shared';
import type { RequestHandler } from 'express';
import type { MobileBankingService } from './mobile-banking.service';

const idOf = (locals: Record<string, unknown>) => (locals.params as { id: string }).id;

export class MbServiceController {
  constructor(private readonly service: MobileBankingService) {}
  list: RequestHandler = async (req, res) => res.json(await this.service.listServices(req.tenantId!));
  create: RequestHandler = async (req, res) => res.status(201).json(await this.service.createService(req.tenantId!, req.body as CreateMbServiceDto));
  update: RequestHandler = async (req, res) => res.json(await this.service.updateService(req.tenantId!, idOf(res.locals), req.body as UpdateMbServiceDto));
}

export class MbEntryController {
  constructor(private readonly service: MobileBankingService) {}
  list: RequestHandler = async (req, res) => res.json(await this.service.listEntries(req.tenantId!, res.locals.query as MbEntryListQuery));
  create: RequestHandler = async (req, res) => res.status(201).json(await this.service.createEntry(req.tenantId!, req.auth!.userId, req.body as CreateMbEntryDto));
  remove: RequestHandler = async (req, res) => {
    await this.service.removeEntry(req.tenantId!, idOf(res.locals));
    res.status(204).end();
  };
}

export class MbPersonController {
  constructor(private readonly service: MobileBankingService) {}
  list: RequestHandler = async (req, res) => {
    const q = res.locals.query as MbPersonListQuery;
    res.json(await this.service.listPeople(req.tenantId!, q.page, q.limit));
  };
  create: RequestHandler = async (req, res) => res.status(201).json(await this.service.createPerson(req.tenantId!, req.body as CreateMbPersonDto));
  remove: RequestHandler = async (req, res) => {
    await this.service.removePerson(req.tenantId!, idOf(res.locals));
    res.status(204).end();
  };
}

export class MbSettingsController {
  constructor(private readonly service: MobileBankingService) {}
  get: RequestHandler = async (req, res) => res.json(await this.service.getSettings(req.tenantId!));
  save: RequestHandler = async (req, res) => res.json(await this.service.saveSettings(req.tenantId!, req.body as MbSettingsDto));
}
