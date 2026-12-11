import type {
  AttendanceDto,
  AttendanceListQuery,
  CreateAttendanceDto,
  CreateHonorariumDto,
  CreateSalaryPaymentDto,
  CreateSalarySettingDto,
  CreateWagesItemDto,
  HonorariumDto,
  HonorariumLineOutDto,
  HonorariumListQuery,
  Page,
  SalaryPaymentDto,
  SalaryPaymentListQuery,
  SalarySettingDto,
  SalarySettingListQuery,
  SrCommissionDto,
  SrCommissionListQuery,
  UpdateAttendanceDto,
  UpdateHonorariumDto,
  UpdateSalaryPaymentDto,
  UpdateWagesItemDto,
  WagesItemDto,
  WagesItemListQuery,
} from '@easypos/shared';
import type { Database } from '../../db/client';
import { withTransaction } from '../../db/transaction';
import type { Clock } from '../../lib/clock';
import { NotFoundError } from '../../lib/errors';
import { offsetOf, toPage } from '../../lib/pagination';
import type { EmployeeService } from '../employees';
import type { UserService } from '../users';
import type { AttendanceRepository } from './attendance.repository';
import type { HonorariumRepository } from './honorarium.repository';
import { toAttendanceDto, toHonorariumDto, toSalaryPaymentDto, toSalarySettingDto, toSrCommissionDto, toWagesItemDto } from './payroll.mapper';
import type { SalaryPaymentRepository } from './salary-payment.repository';
import type { SalarySettingRepository } from './salary-setting.repository';
import type { SrCommissionRepository } from './sr-commission.repository';
import type { WagesItemRepository } from './wages-item.repository';

export interface PayrollServiceDeps {
  db: Database;
  wagesItems: WagesItemRepository;
  honoraria: HonorariumRepository;
  salarySettings: SalarySettingRepository;
  salaryPayments: SalaryPaymentRepository;
  attendance: AttendanceRepository;
  srCommissions: SrCommissionRepository;
  employees: EmployeeService;
  users: UserService;
  clock: Clock;
}

export class PayrollService {
  constructor(private readonly deps: PayrollServiceDeps) {}

  private employeeOf(tenantId: string, id: string | null) {
    return id ? this.deps.employees.getById(tenantId, id).catch(() => undefined) : Promise.resolve(undefined);
  }

  // ---- wages items (the honorarium catalogue) ----
  async listWagesItems(tenantId: string, q: WagesItemListQuery): Promise<Page<WagesItemDto>> {
    const { page, limit, ...filter } = q;
    const { rows, total } = await this.deps.wagesItems.list(tenantId, { ...filter, limit, offset: offsetOf(page, limit) });
    return toPage(rows.map(toWagesItemDto), total, page, limit);
  }

  async createWagesItem(tenantId: string, actorId: string, input: CreateWagesItemDto): Promise<WagesItemDto> {
    const { db, wagesItems, users } = this.deps;
    const actor = await users.getById(tenantId, actorId);
    return withTransaction(db, async (tx) => {
      const seq = await wagesItems.nextSeq(tenantId, tx);
      const row = await wagesItems.create(tenantId, { ...input, seq, code: `WI${String(seq).padStart(5, '0')}`, entryBy: actor?.name ?? 'Unknown' }, tx);
      return toWagesItemDto(row);
    });
  }

  async updateWagesItem(tenantId: string, id: string, input: UpdateWagesItemDto): Promise<WagesItemDto> {
    const row = await this.deps.wagesItems.update(tenantId, id, input);
    if (!row) throw new NotFoundError('Wages item');
    return toWagesItemDto(row);
  }

  // ---- honoraria ----
  async listHonoraria(tenantId: string, q: HonorariumListQuery): Promise<Page<HonorariumDto>> {
    const { page, limit, ...filter } = q;
    const { rows, total } = await this.deps.honoraria.list(tenantId, { ...filter, limit, offset: offsetOf(page, limit) });
    return toPage(rows.map(toHonorariumDto), total, page, limit);
  }

  private linesOf(lines: CreateHonorariumDto['lines']): HonorariumLineOutDto[] {
    return lines.map((l) => ({ ...l, amount: Math.round(l.qty * l.price) }));
  }

  async createHonorarium(tenantId: string, actorId: string, input: CreateHonorariumDto): Promise<HonorariumDto> {
    const { db, honoraria, users } = this.deps;
    const [employee, actor] = await Promise.all([this.employeeOf(tenantId, input.employeeId), users.getById(tenantId, actorId)]);
    const lines = this.linesOf(input.lines);
    const total = lines.reduce((a, l) => a + l.amount, 0);
    return withTransaction(db, async (tx) => {
      const seq = await honoraria.nextSeq(tenantId, tx);
      const row = await honoraria.create(
        tenantId,
        { seq, invoice: `WG${String(seq).padStart(5, '0')}`, date: input.date, employeeId: input.employeeId, employeeName: employee?.name ?? '', remarks: input.remarks, lines, total, entryBy: actor?.name ?? 'Unknown' },
        tx,
      );
      return toHonorariumDto(row);
    });
  }

  async updateHonorarium(tenantId: string, id: string, input: UpdateHonorariumDto): Promise<HonorariumDto> {
    const employee = input.employeeId !== undefined ? await this.employeeOf(tenantId, input.employeeId) : undefined;
    const lines = input.lines !== undefined ? this.linesOf(input.lines) : undefined;
    const row = await this.deps.honoraria.update(tenantId, id, {
      ...(input.date !== undefined ? { date: input.date } : {}),
      ...(input.employeeId !== undefined ? { employeeId: input.employeeId, employeeName: employee?.name ?? '' } : {}),
      ...(input.remarks !== undefined ? { remarks: input.remarks } : {}),
      ...(lines !== undefined ? { lines, total: lines.reduce((a, l) => a + l.amount, 0) } : {}),
    });
    if (!row) throw new NotFoundError('Honorarium');
    return toHonorariumDto(row);
  }

  // ---- salary settings ----
  async listSalarySettings(tenantId: string, q: SalarySettingListQuery): Promise<Page<SalarySettingDto>> {
    const { page, limit, ...filter } = q;
    const { rows, total } = await this.deps.salarySettings.list(tenantId, { ...filter, limit, offset: offsetOf(page, limit) });
    return toPage(rows.map(toSalarySettingDto), total, page, limit);
  }

  /** The total and grand total are worked out here, never trusted from the screen. */
  async createSalarySetting(tenantId: string, input: CreateSalarySettingDto): Promise<SalarySettingDto> {
    const employee = await this.employeeOf(tenantId, input.employeeId);
    const totalSalary = input.basic + input.overTimeAmount;
    const grandTotal = Math.max(0, totalSalary - input.absentAmount);
    const row = await this.deps.salarySettings.create(tenantId, {
      date: input.date,
      month: input.month,
      settingType: input.settingType,
      employeeType: input.employeeType,
      employeeId: input.employeeId,
      employeeName: employee?.name ?? '',
      designation: employee?.designation ?? '',
      basic: input.basic,
      overTime: Math.round(input.overTime),
      overTimeAmount: input.overTimeAmount,
      totalSalary,
      absent: Math.round(input.absent),
      absentAmount: input.absentAmount,
      grandTotal,
      all: input.all,
    });
    return toSalarySettingDto(row);
  }

  // ---- salary payments ----
  async listSalaryPayments(tenantId: string, q: SalaryPaymentListQuery): Promise<Page<SalaryPaymentDto>> {
    const { page, limit, ...filter } = q;
    const { rows, total } = await this.deps.salaryPayments.list(tenantId, { ...filter, limit, offset: offsetOf(page, limit) });
    return toPage(rows.map(toSalaryPaymentDto), total, page, limit);
  }

  async createSalaryPayment(tenantId: string, actorId: string, input: CreateSalaryPaymentDto): Promise<SalaryPaymentDto> {
    const { db, salaryPayments, users } = this.deps;
    const [employee, actor] = await Promise.all([this.employeeOf(tenantId, input.employeeId), users.getById(tenantId, actorId)]);
    return withTransaction(db, async (tx) => {
      const seq = await salaryPayments.nextSeq(tenantId, tx);
      const row = await salaryPayments.create(
        tenantId,
        {
          seq, invoice: `EP${String(seq).padStart(5, '0')}`, date: input.date, employeeId: input.employeeId, employeeName: employee?.name ?? '', mobile: employee?.mobile ?? '', address: employee?.presentAddress ?? '',
          amount: input.amount, payMode: input.payMode, note: input.note, sms: input.sms, entryBy: actor?.name ?? 'Unknown',
        },
        tx,
      );
      return toSalaryPaymentDto(row);
    });
  }

  async updateSalaryPayment(tenantId: string, id: string, input: UpdateSalaryPaymentDto): Promise<SalaryPaymentDto> {
    const employee = input.employeeId !== undefined ? await this.employeeOf(tenantId, input.employeeId) : undefined;
    const row = await this.deps.salaryPayments.update(tenantId, id, {
      ...input,
      ...(input.employeeId !== undefined ? { employeeName: employee?.name ?? '', mobile: employee?.mobile ?? '', address: employee?.presentAddress ?? '' } : {}),
    });
    if (!row) throw new NotFoundError('Salary payment');
    return toSalaryPaymentDto(row);
  }

  // ---- attendance ----
  async listAttendance(tenantId: string, q: AttendanceListQuery): Promise<Page<AttendanceDto>> {
    const { page, limit, ...filter } = q;
    const { rows, total } = await this.deps.attendance.list(tenantId, { ...filter, limit, offset: offsetOf(page, limit) });
    return toPage(rows.map(toAttendanceDto), total, page, limit);
  }

  /** One row per date: a second save for the same date replaces the first instead of adding another. */
  async createAttendance(tenantId: string, input: CreateAttendanceDto): Promise<AttendanceDto> {
    const { db, attendance } = this.deps;
    return withTransaction(db, async (tx) => {
      const earlier = await attendance.findByDate(tenantId, input.date, tx);
      const row = earlier ? await attendance.update(tenantId, earlier.id, input.marks, tx) : await attendance.create(tenantId, input, tx);
      return toAttendanceDto(row!);
    });
  }

  async updateAttendance(tenantId: string, id: string, input: UpdateAttendanceDto): Promise<AttendanceDto> {
    const row = await this.deps.attendance.update(tenantId, id, input.marks);
    if (!row) throw new NotFoundError('Attendance');
    return toAttendanceDto(row);
  }

  // ---- SR sales commission (read only so far) ----
  async listSrCommissions(tenantId: string, q: SrCommissionListQuery): Promise<Page<SrCommissionDto>> {
    const { page, limit, ...filter } = q;
    const { rows, total } = await this.deps.srCommissions.list(tenantId, { ...filter, limit, offset: offsetOf(page, limit) });
    return toPage(rows.map(toSrCommissionDto), total, page, limit);
  }
}
