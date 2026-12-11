import type {
  AttendanceListQuery,
  CreateAttendanceDto,
  CreateHonorariumDto,
  CreateSalaryPaymentDto,
  CreateSalarySettingDto,
  CreateWagesItemDto,
  HonorariumListQuery,
  SalaryPaymentListQuery,
  SalarySettingListQuery,
  SrCommissionListQuery,
  UpdateAttendanceDto,
  UpdateHonorariumDto,
  UpdateSalaryPaymentDto,
  UpdateWagesItemDto,
  WagesItemListQuery,
} from '@easypos/shared';
import type { RequestHandler } from 'express';
import type { PayrollService } from './payroll.service';

const idOf = (locals: Record<string, unknown>) => (locals.params as { id: string }).id;

export class WagesItemController {
  constructor(private readonly service: PayrollService) {}
  list: RequestHandler = async (req, res) => res.json(await this.service.listWagesItems(req.tenantId!, res.locals.query as WagesItemListQuery));
  create: RequestHandler = async (req, res) => res.status(201).json(await this.service.createWagesItem(req.tenantId!, req.auth!.userId, req.body as CreateWagesItemDto));
  update: RequestHandler = async (req, res) => res.json(await this.service.updateWagesItem(req.tenantId!, idOf(res.locals), req.body as UpdateWagesItemDto));
}

export class HonorariumController {
  constructor(private readonly service: PayrollService) {}
  list: RequestHandler = async (req, res) => res.json(await this.service.listHonoraria(req.tenantId!, res.locals.query as HonorariumListQuery));
  create: RequestHandler = async (req, res) => res.status(201).json(await this.service.createHonorarium(req.tenantId!, req.auth!.userId, req.body as CreateHonorariumDto));
  update: RequestHandler = async (req, res) => res.json(await this.service.updateHonorarium(req.tenantId!, idOf(res.locals), req.body as UpdateHonorariumDto));
}

export class SalarySettingController {
  constructor(private readonly service: PayrollService) {}
  list: RequestHandler = async (req, res) => res.json(await this.service.listSalarySettings(req.tenantId!, res.locals.query as SalarySettingListQuery));
  create: RequestHandler = async (req, res) => res.status(201).json(await this.service.createSalarySetting(req.tenantId!, req.body as CreateSalarySettingDto));
}

export class SalaryPaymentController {
  constructor(private readonly service: PayrollService) {}
  list: RequestHandler = async (req, res) => res.json(await this.service.listSalaryPayments(req.tenantId!, res.locals.query as SalaryPaymentListQuery));
  create: RequestHandler = async (req, res) => res.status(201).json(await this.service.createSalaryPayment(req.tenantId!, req.auth!.userId, req.body as CreateSalaryPaymentDto));
  update: RequestHandler = async (req, res) => res.json(await this.service.updateSalaryPayment(req.tenantId!, idOf(res.locals), req.body as UpdateSalaryPaymentDto));
}

export class AttendanceController {
  constructor(private readonly service: PayrollService) {}
  list: RequestHandler = async (req, res) => res.json(await this.service.listAttendance(req.tenantId!, res.locals.query as AttendanceListQuery));
  create: RequestHandler = async (req, res) => res.status(201).json(await this.service.createAttendance(req.tenantId!, req.body as CreateAttendanceDto));
  update: RequestHandler = async (req, res) => res.json(await this.service.updateAttendance(req.tenantId!, idOf(res.locals), req.body as UpdateAttendanceDto));
}

export class SrCommissionController {
  constructor(private readonly service: PayrollService) {}
  list: RequestHandler = async (req, res) => res.json(await this.service.listSrCommissions(req.tenantId!, res.locals.query as SrCommissionListQuery));
}
