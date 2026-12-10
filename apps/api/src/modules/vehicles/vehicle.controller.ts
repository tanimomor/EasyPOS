import type {
  CollectListQuery,
  CreateCollectDto,
  CreateDowntimeDto,
  CreateDriverDto,
  CreateServiceExpenseDto,
  CreateVehicleDto,
  DowntimeListQuery,
  DriverListQuery,
  ServiceExpenseListQuery,
  UpdateCollectDto,
  UpdateDowntimeDto,
  UpdateDriverDto,
  UpdateVehicleDto,
  VehicleListQuery,
} from '@easypos/shared';
import type { RequestHandler } from 'express';
import type { VehicleService } from './vehicle.service';

const idOf = (locals: Record<string, unknown>) => (locals.params as { id: string }).id;

export class VehicleController {
  constructor(private readonly service: VehicleService) {}
  list: RequestHandler = async (req, res) => res.json(await this.service.listVehicles(req.tenantId!, res.locals.query as VehicleListQuery));
  create: RequestHandler = async (req, res) => res.status(201).json(await this.service.createVehicle(req.tenantId!, req.body as CreateVehicleDto));
  update: RequestHandler = async (req, res) => res.json(await this.service.updateVehicle(req.tenantId!, idOf(res.locals), req.body as UpdateVehicleDto));
  remove: RequestHandler = async (req, res) => {
    await this.service.removeVehicle(req.tenantId!, idOf(res.locals));
    res.status(204).end();
  };
}

export class DriverController {
  constructor(private readonly service: VehicleService) {}
  list: RequestHandler = async (req, res) => res.json(await this.service.listDrivers(req.tenantId!, res.locals.query as DriverListQuery));
  create: RequestHandler = async (req, res) => res.status(201).json(await this.service.createDriver(req.tenantId!, req.body as CreateDriverDto));
  update: RequestHandler = async (req, res) => res.json(await this.service.updateDriver(req.tenantId!, idOf(res.locals), req.body as UpdateDriverDto));
  remove: RequestHandler = async (req, res) => {
    await this.service.removeDriver(req.tenantId!, idOf(res.locals));
    res.status(204).end();
  };
}

export class CollectController {
  constructor(private readonly service: VehicleService) {}
  list: RequestHandler = async (req, res) => res.json(await this.service.listCollects(req.tenantId!, res.locals.query as CollectListQuery));
  create: RequestHandler = async (req, res) => res.status(201).json(await this.service.createCollect(req.tenantId!, req.body as CreateCollectDto));
  update: RequestHandler = async (req, res) => res.json(await this.service.updateCollect(req.tenantId!, idOf(res.locals), req.body as UpdateCollectDto));
}

export class ServiceExpenseController {
  constructor(private readonly service: VehicleService) {}
  list: RequestHandler = async (req, res) => res.json(await this.service.listServiceExpenses(req.tenantId!, res.locals.query as ServiceExpenseListQuery));
  create: RequestHandler = async (req, res) => res.status(201).json(await this.service.createServiceExpense(req.tenantId!, req.auth!.userId, req.body as CreateServiceExpenseDto));
  remove: RequestHandler = async (req, res) => {
    await this.service.removeServiceExpense(req.tenantId!, idOf(res.locals));
    res.status(204).end();
  };
}

export class DowntimeController {
  constructor(private readonly service: VehicleService) {}
  list: RequestHandler = async (req, res) => res.json(await this.service.listDowntimes(req.tenantId!, res.locals.query as DowntimeListQuery));
  create: RequestHandler = async (req, res) => res.status(201).json(await this.service.createDowntime(req.tenantId!, req.body as CreateDowntimeDto));
  update: RequestHandler = async (req, res) => res.json(await this.service.updateDowntime(req.tenantId!, idOf(res.locals), req.body as UpdateDowntimeDto));
  remove: RequestHandler = async (req, res) => {
    await this.service.removeDowntime(req.tenantId!, idOf(res.locals));
    res.status(204).end();
  };
}
