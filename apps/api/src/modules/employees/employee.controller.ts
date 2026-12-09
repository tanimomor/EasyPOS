import type { CreateEmployeeDto, EmployeeListQuery, UpdateEmployeeDto } from '@easypos/shared';
import type { RequestHandler } from 'express';
import type { EmployeeService } from './employee.service';

const idOf = (locals: Record<string, unknown>) => (locals.params as { id: string }).id;

export class EmployeeController {
  constructor(private readonly service: EmployeeService) {}

  list: RequestHandler = async (req, res) => {
    res.json(await this.service.list(req.tenantId!, res.locals.query as EmployeeListQuery));
  };
  getById: RequestHandler = async (req, res) => {
    res.json(await this.service.getById(req.tenantId!, idOf(res.locals)));
  };
  nextCode: RequestHandler = async (req, res) => {
    res.json(await this.service.nextCode(req.tenantId!));
  };
  create: RequestHandler = async (req, res) => {
    res.status(201).json(await this.service.create(req.tenantId!, req.auth!.userId, req.body as CreateEmployeeDto));
  };
  update: RequestHandler = async (req, res) => {
    res.json(await this.service.update(req.tenantId!, idOf(res.locals), req.body as UpdateEmployeeDto));
  };
}
