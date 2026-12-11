import type { AttendanceDto, HonorariumDto, HonorariumLineOutDto, SalaryPaymentDto, SalarySettingDto, SrCommissionDto, WagesItemDto } from '@easypos/shared';
import type { AttendanceRow } from './attendance.repository';
import type { HonorariumRow } from './honorarium.repository';
import type { SalaryPaymentRow } from './salary-payment.repository';
import type { SalarySettingRow } from './salary-setting.repository';
import type { SrCommissionRow } from './sr-commission.repository';
import type { WagesItemRow } from './wages-item.repository';

export const toWagesItemDto = (row: WagesItemRow): WagesItemDto => ({
  id: row.id,
  code: row.code,
  name: row.name,
  price: row.price,
  active: row.active,
  entry: row.entryBy,
  createdAt: row.createdAt.toISOString(),
});

export const toHonorariumDto = (row: HonorariumRow): HonorariumDto => ({
  id: row.id,
  invoice: row.invoice,
  date: row.date,
  employeeId: row.employeeId ?? '',
  employeeName: row.employeeName,
  remarks: row.remarks,
  lines: row.lines as HonorariumLineOutDto[],
  total: row.total,
  entry: row.entryBy,
  createdAt: row.createdAt.toISOString(),
});

export const toSalarySettingDto = (row: SalarySettingRow): SalarySettingDto => ({
  id: row.id,
  date: row.date,
  month: row.month,
  settingType: row.settingType,
  employeeType: row.employeeType,
  employeeId: row.employeeId,
  employeeName: row.employeeName,
  designation: row.designation,
  basic: row.basic,
  overTime: row.overTime,
  overTimeAmount: row.overTimeAmount,
  totalSalary: row.totalSalary,
  absent: row.absent,
  absentAmount: row.absentAmount,
  grandTotal: row.grandTotal,
  all: row.all,
  createdAt: row.createdAt.toISOString(),
});

export const toSalaryPaymentDto = (row: SalaryPaymentRow): SalaryPaymentDto => ({
  id: row.id,
  invoice: row.invoice,
  date: row.date,
  employeeId: row.employeeId ?? '',
  employeeName: row.employeeName,
  mobile: row.mobile,
  address: row.address,
  amount: row.amount,
  payMode: row.payMode as SalaryPaymentDto['payMode'],
  note: row.note,
  sms: row.sms,
  entry: row.entryBy,
  createdAt: row.createdAt.toISOString(),
});

export const toAttendanceDto = (row: AttendanceRow): AttendanceDto => ({
  id: row.id,
  date: row.date,
  marks: row.marks as AttendanceDto['marks'],
  createdAt: row.createdAt.toISOString(),
});

export const toSrCommissionDto = (row: SrCommissionRow): SrCommissionDto => ({
  id: row.id,
  period: row.period,
  employee: row.employee,
  netTotal: row.netTotal,
  percent: row.percent,
  amount: row.amount,
  date: row.date,
  createdAt: row.createdAt.toISOString(),
});
