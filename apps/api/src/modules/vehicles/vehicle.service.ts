import type {
  CollectDto,
  CollectListQuery,
  CreateCollectDto,
  CreateDowntimeDto,
  CreateDriverDto,
  CreateServiceExpenseDto,
  CreateVehicleDto,
  DowntimeDto,
  DowntimeListQuery,
  DriverDto,
  DriverListQuery,
  Page,
  ServiceExpenseDto,
  ServiceExpenseListQuery,
  UpdateCollectDto,
  UpdateDowntimeDto,
  UpdateDriverDto,
  UpdateVehicleDto,
  VehicleDto,
  VehicleListQuery,
} from '@easypos/shared';
import type { Database } from '../../db/client';
import { withTransaction } from '../../db/transaction';
import { shopDate, type Clock } from '../../lib/clock';
import { NotFoundError } from '../../lib/errors';
import { offsetOf, toPage } from '../../lib/pagination';
import type { UserService } from '../users';
import type { CollectRepository } from './collect.repository';
import type { DowntimeRepository } from './downtime.repository';
import type { DriverRepository } from './driver.repository';
import type { ServiceExpenseRepository } from './service-expense.repository';
import { toCollectDto, toDowntimeDto, toDriverDto, toServiceExpenseDto, toVehicleDto } from './vehicle.mapper';
import type { VehicleRepository } from './vehicle.repository';

export interface VehicleServiceDeps {
  db: Database;
  vehicles: VehicleRepository;
  drivers: DriverRepository;
  collects: CollectRepository;
  serviceExpenses: ServiceExpenseRepository;
  downtimes: DowntimeRepository;
  users: UserService;
  clock: Clock;
}

export class VehicleService {
  constructor(private readonly deps: VehicleServiceDeps) {}

  // ---- vehicles ----
  async listVehicles(tenantId: string, q: VehicleListQuery): Promise<Page<VehicleDto>> {
    const { page, limit, ...filter } = q;
    const { rows, total } = await this.deps.vehicles.list(tenantId, { ...filter, limit, offset: offsetOf(page, limit) });
    return toPage(rows.map(toVehicleDto), total, page, limit);
  }

  async createVehicle(tenantId: string, input: CreateVehicleDto): Promise<VehicleDto> {
    const row = await this.deps.vehicles.create(tenantId, input);
    return toVehicleDto(row);
  }

  async updateVehicle(tenantId: string, id: string, input: UpdateVehicleDto): Promise<VehicleDto> {
    const row = await this.deps.vehicles.update(tenantId, id, input);
    if (!row) throw new NotFoundError('Vehicle');
    return toVehicleDto(row);
  }

  async removeVehicle(tenantId: string, id: string): Promise<void> {
    const removed = await this.deps.vehicles.remove(tenantId, id);
    if (!removed) throw new NotFoundError('Vehicle');
  }

  // ---- drivers ----
  async listDrivers(tenantId: string, q: DriverListQuery): Promise<Page<DriverDto>> {
    const { page, limit, ...filter } = q;
    const { rows, total } = await this.deps.drivers.list(tenantId, { ...filter, limit, offset: offsetOf(page, limit) });
    return toPage(rows.map(toDriverDto), total, page, limit);
  }

  async createDriver(tenantId: string, input: CreateDriverDto): Promise<DriverDto> {
    const row = await this.deps.drivers.create(tenantId, input);
    return toDriverDto(row);
  }

  async updateDriver(tenantId: string, id: string, input: UpdateDriverDto): Promise<DriverDto> {
    const row = await this.deps.drivers.update(tenantId, id, input);
    if (!row) throw new NotFoundError('Driver');
    return toDriverDto(row);
  }

  async removeDriver(tenantId: string, id: string): Promise<void> {
    const removed = await this.deps.drivers.remove(tenantId, id);
    if (!removed) throw new NotFoundError('Driver');
  }

  // ---- daily collection ----
  private async namesOf(tenantId: string, vehicleIds: string[], driverIds: string[]) {
    const { vehicles, drivers } = this.deps;
    const [v, d] = await Promise.all([vehicles.findByIds(tenantId, [...new Set(vehicleIds)]), drivers.findByIds(tenantId, [...new Set(driverIds)])]);
    return { vehicleNames: new Map(v.map((x) => [x.id, x.number])), driverNames: new Map(d.map((x) => [x.id, x.name])) };
  }

  async listCollects(tenantId: string, q: CollectListQuery): Promise<Page<CollectDto>> {
    const { collects } = this.deps;
    const { page, limit, ...filter } = q;
    const { rows, total } = await collects.list(tenantId, { ...filter, limit, offset: offsetOf(page, limit) });
    const { vehicleNames, driverNames } = await this.namesOf(
      tenantId,
      rows.map((r) => r.vehicleId),
      rows.map((r) => r.driverId).filter((x): x is string => !!x),
    );
    const dtos = rows.map((r) => toCollectDto(r, vehicleNames.get(r.vehicleId) ?? '', (r.driverId && driverNames.get(r.driverId)) ?? ''));
    return toPage(dtos, total, page, limit);
  }

  async createCollect(tenantId: string, input: CreateCollectDto): Promise<CollectDto> {
    const { vehicles, drivers, collects } = this.deps;
    const vehicle = await vehicles.findById(tenantId, input.vehicleId);
    if (!vehicle) throw new NotFoundError('Vehicle');
    const driverId = input.driverId ?? vehicle.driverId;
    const driver = driverId ? await drivers.findById(tenantId, driverId) : undefined;
    const row = await collects.create(tenantId, { ...input, driverId: driverId ?? null, deposit: input.deposit || vehicle.dailyTarget });
    return toCollectDto(row, vehicle.number, driver?.name ?? '');
  }

  async updateCollect(tenantId: string, id: string, input: UpdateCollectDto): Promise<CollectDto> {
    const { vehicles, drivers, collects } = this.deps;
    const row = await collects.update(tenantId, id, input);
    if (!row) throw new NotFoundError('Collection');
    const [vehicle, driver] = await Promise.all([vehicles.findById(tenantId, row.vehicleId), row.driverId ? drivers.findById(tenantId, row.driverId) : undefined]);
    return toCollectDto(row, vehicle?.number ?? '', driver?.name ?? '');
  }

  // ---- service / expense ----
  async listServiceExpenses(tenantId: string, q: ServiceExpenseListQuery): Promise<Page<ServiceExpenseDto>> {
    const { serviceExpenses, vehicles } = this.deps;
    const { page, limit, ...filter } = q;
    const { rows, total } = await serviceExpenses.list(tenantId, { ...filter, limit, offset: offsetOf(page, limit) });
    const vs = await vehicles.findByIds(tenantId, [...new Set(rows.map((r) => r.vehicleId))]);
    const names = new Map(vs.map((v) => [v.id, v.number]));
    return toPage(rows.map((r) => toServiceExpenseDto(r, names.get(r.vehicleId) ?? '')), total, page, limit);
  }

  async createServiceExpense(tenantId: string, actorId: string, input: CreateServiceExpenseDto): Promise<ServiceExpenseDto> {
    const { db, vehicles, serviceExpenses, users, clock } = this.deps;
    const vehicle = await vehicles.findById(tenantId, input.vehicleId);
    if (!vehicle) throw new NotFoundError('Vehicle');
    const actor = await users.getById(tenantId, actorId);
    const date = shopDate(clock.now());
    return withTransaction(db, async (tx) => {
      const seq = await serviceExpenses.nextSeq(tenantId, tx);
      const row = await serviceExpenses.create(tenantId, { ...input, seq, voucher: `CNGSVC-${date.slice(0, 7).replace('-', '')}.${seq}`, entryBy: actor?.name ?? 'Unknown' }, tx);
      return toServiceExpenseDto(row, vehicle.number);
    });
  }

  async removeServiceExpense(tenantId: string, id: string): Promise<void> {
    const removed = await this.deps.serviceExpenses.remove(tenantId, id);
    if (!removed) throw new NotFoundError('Service / expense entry');
  }

  // ---- downtime ----
  async listDowntimes(tenantId: string, q: DowntimeListQuery): Promise<Page<DowntimeDto>> {
    const { downtimes, vehicles, drivers } = this.deps;
    const { page, limit, ...filter } = q;
    const { rows, total } = await downtimes.list(tenantId, { ...filter, limit, offset: offsetOf(page, limit) });
    const vs = await vehicles.findByIds(tenantId, [...new Set(rows.map((r) => r.vehicleId))]);
    const names = new Map(vs.map((v) => [v.id, v.number]));
    const ds = await drivers.findByIds(tenantId, vs.map((v) => v.driverId).filter((x): x is string => !!x));
    const driverById = new Map(ds.map((d) => [d.id, d.name]));
    const driverOfVehicle = new Map(vs.map((v) => [v.id, v.driverId ? (driverById.get(v.driverId) ?? '') : '']));
    return toPage(rows.map((r) => toDowntimeDto(r, names.get(r.vehicleId) ?? '', driverOfVehicle.get(r.vehicleId) ?? '')), total, page, limit);
  }

  async createDowntime(tenantId: string, input: CreateDowntimeDto): Promise<DowntimeDto> {
    const { vehicles, drivers, downtimes } = this.deps;
    const vehicle = await vehicles.findById(tenantId, input.vehicleId);
    if (!vehicle) throw new NotFoundError('Vehicle');
    const driver = vehicle.driverId ? await drivers.findById(tenantId, vehicle.driverId) : undefined;
    const days = input.restarted ? Math.max(1, Math.round((Date.parse(input.restarted) - Date.parse(input.from)) / 86400000) + 1) : 1;
    const row = await downtimes.create(tenantId, { ...input, loss: input.loss || vehicle.dailyTarget * days });
    return toDowntimeDto(row, vehicle.number, driver?.name ?? '');
  }

  async updateDowntime(tenantId: string, id: string, input: UpdateDowntimeDto): Promise<DowntimeDto> {
    const { vehicles, drivers, downtimes } = this.deps;
    const row = await downtimes.update(tenantId, id, input);
    if (!row) throw new NotFoundError('Downtime');
    const vehicle = await vehicles.findById(tenantId, row.vehicleId);
    const driver = vehicle?.driverId ? await drivers.findById(tenantId, vehicle.driverId) : undefined;
    return toDowntimeDto(row, vehicle?.number ?? '', driver?.name ?? '');
  }

  async removeDowntime(tenantId: string, id: string): Promise<void> {
    const removed = await this.deps.downtimes.remove(tenantId, id);
    if (!removed) throw new NotFoundError('Downtime');
  }
}
