import type { AttendanceDto, CreateAttendanceDto, CreateHonorariumDto, CreateSalaryPaymentDto, CreateSalarySettingDto, CreateWagesItemDto, HonorariumDto, HonorariumLineOutDto, Page, SalaryPaymentDto, SalarySettingDto, SrCommissionDto, WagesItemDto } from '@easypos/shared';
import { http } from '@/shared/api/http';
import { createApiCollection } from '@/shared/lib/api-collection';
import { toPoisha, toTaka } from '@/shared/lib/money';

/** Every collection of Employee lives here, so moving a screen to the API changes this file only. */

const n = (v: unknown) => Number(v) || 0;

/** An employee as the screens use it: money in taka (the API keeps whole poisha). Its data comes from the API. */
export type Employee = {
  id: string;
  /** The "Employee ID" people see, like EMP-202612.1.1. */
  ref: string;
  name: string;
  date: string;
  type: string;
  district: string;
  thana: string;
  fatherName: string;
  motherName: string;
  birthDate: string;
  marital: string;
  blood: string;
  gender: string;
  religion: string;
  presentAddress: string;
  permanentAddress: string;
  mobile: string;
  nid: string;
  email: string;
  image: string;
  designation: string;
  workingHours: number | '';
  salary: number | '';
  conveyance: number | '';
  iftar: number | '';
  eidBonus: number | '';
  increment: string;
  prevCompany: string;
  prevCompanyAddress: string;
  prevDesignation: string;
  prevSalary: number | '';
  joinDate: string;
  endDate: string;
  opening: number | '';
  active: boolean;
  autoSalary: boolean;
  entry: string;
};

export type SalarySetting = {
  id: string;
  date: string;
  month: string;
  settingType: string;
  employeeType: string;
  employeeId: string;
  employeeName: string;
  designation: string;
  basic: number | '';
  overTime: number | '';
  overTimeAmount: number | '';
  totalSalary: number;
  absent: number | '';
  absentAmount: number | '';
  grandTotal: number;
  all: boolean;
};
const salarySettingOf = (d: SalarySettingDto): SalarySetting => ({
  id: d.id, date: d.date, month: d.month, settingType: d.settingType, employeeType: d.employeeType, employeeId: d.employeeId ?? '', employeeName: d.employeeName, designation: d.designation,
  basic: toTaka(d.basic), overTime: d.overTime, overTimeAmount: toTaka(d.overTimeAmount), totalSalary: toTaka(d.totalSalary), absent: d.absent, absentAmount: toTaka(d.absentAmount), grandTotal: toTaka(d.grandTotal), all: d.all,
});
const salarySettingBody = (s: Omit<SalarySetting, 'id' | 'employeeName' | 'designation' | 'totalSalary' | 'grandTotal'>): CreateSalarySettingDto => ({
  date: s.date, month: s.month, settingType: s.settingType, employeeType: s.employeeType, employeeId: s.employeeId || null,
  basic: toPoisha(n(s.basic)), overTime: n(s.overTime), overTimeAmount: toPoisha(n(s.overTimeAmount)), absent: n(s.absent), absentAmount: toPoisha(n(s.absentAmount)), all: s.all,
});

export const salarySettings = createApiCollection<SalarySetting>('employee-salary-settings', {
  list: async (page, limit) => {
    const p = await http.get<Page<SalarySettingDto>>('/salary-settings', { page, limit });
    return { ...p, items: p.items.map(salarySettingOf) };
  },
  create: async (row) => salarySettingOf(await http.post<SalarySettingDto>('/salary-settings', salarySettingBody(row))),
});

export type SalaryPayment = {
  id: string;
  invoice: string;
  date: string;
  employeeId: string;
  employeeName: string;
  mobile: string;
  address: string;
  amount: number | '';
  payMode: string;
  note: string;
  sms: boolean;
  entry: string;
};
const salaryPaymentOf = (d: SalaryPaymentDto): SalaryPayment => ({ ...d, employeeId: d.employeeId ?? '', amount: toTaka(d.amount) });
const salaryPaymentBody = (p: Partial<SalaryPayment>): Partial<CreateSalaryPaymentDto> => ({ ...p, payMode: p.payMode as CreateSalaryPaymentDto['payMode'], amount: p.amount === undefined ? undefined : toPoisha(n(p.amount)) });

export const salaryPayments = createApiCollection<SalaryPayment>('employee-salary-payments', {
  list: async (page, limit) => {
    const p = await http.get<Page<SalaryPaymentDto>>('/salary-payments', { page, limit });
    return { ...p, items: p.items.map(salaryPaymentOf) };
  },
  create: async (row) => salaryPaymentOf(await http.post<SalaryPaymentDto>('/salary-payments', salaryPaymentBody(row) as CreateSalaryPaymentDto)),
  update: async (id, patch) => salaryPaymentOf(await http.patch<SalaryPaymentDto>(`/salary-payments/${id}`, salaryPaymentBody(patch))),
});

export type Attendance = { id: string; date: string; marks: Record<string, 'P' | 'A' | 'L'> };
const attendanceOf = (d: AttendanceDto): Attendance => ({ id: d.id, date: d.date, marks: d.marks });

export const attendances = createApiCollection<Attendance>('employee-attendance', {
  list: async (page, limit) => {
    const p = await http.get<Page<AttendanceDto>>('/attendance', { page, limit });
    return { ...p, items: p.items.map(attendanceOf) };
  },
  create: async (row) => attendanceOf(await http.post<AttendanceDto>('/attendance', row as CreateAttendanceDto)),
  update: async (id, patch) => attendanceOf(await http.patch<AttendanceDto>(`/attendance/${id}`, { marks: patch.marks })),
});

export type WagesItem = { id: string; code: string; name: string; price: number | ''; active: boolean; entry: string };
const wagesItemOf = (d: WagesItemDto): WagesItem => ({ ...d, price: toTaka(d.price) });
const wagesItemBody = (w: Partial<WagesItem>): Partial<CreateWagesItemDto> => ({ ...w, price: w.price === undefined ? undefined : toPoisha(n(w.price)) });

export const wagesItems = createApiCollection<WagesItem>('wages-items', {
  list: async (page, limit) => {
    const p = await http.get<Page<WagesItemDto>>('/wages-items', { page, limit });
    return { ...p, items: p.items.map(wagesItemOf) };
  },
  create: async (row) => wagesItemOf(await http.post<WagesItemDto>('/wages-items', wagesItemBody(row) as CreateWagesItemDto)),
  update: async (id, patch) => wagesItemOf(await http.patch<WagesItemDto>(`/wages-items/${id}`, wagesItemBody(patch))),
});

export type Honorarium = {
  id: string;
  invoice: string;
  date: string;
  employeeId: string;
  employeeName: string;
  total: number;
  remarks: string;
  lines: Array<Record<string, string | number | boolean>>;
  entry: string;
};
const honorariumLineOf = (l: HonorariumLineOutDto): Record<string, string | number | boolean> => ({ itemId: l.itemId, name: l.name, qty: l.qty, price: toTaka(l.price), amount: toTaka(l.amount) });
const honorariumLineBody = (l: Record<string, unknown>) => ({ itemId: String(l.itemId ?? ''), name: String(l.name ?? ''), qty: n(l.qty), price: toPoisha(n(l.price)) });
const honorariumOf = (d: HonorariumDto): Honorarium => ({ id: d.id, invoice: d.invoice, date: d.date, employeeId: d.employeeId ?? '', employeeName: d.employeeName, total: toTaka(d.total), remarks: d.remarks, entry: d.entry, lines: d.lines.map(honorariumLineOf) });
const honorariumBody = (h: Partial<Honorarium>): Partial<CreateHonorariumDto> => ({ date: h.date, employeeId: h.employeeId, remarks: h.remarks, lines: h.lines?.map(honorariumLineBody) });

export const honoraria = createApiCollection<Honorarium>('honoraria', {
  list: async (page, limit) => {
    const p = await http.get<Page<HonorariumDto>>('/honoraria', { page, limit });
    return { ...p, items: p.items.map(honorariumOf) };
  },
  create: async (row) => honorariumOf(await http.post<HonorariumDto>('/honoraria', honorariumBody(row) as CreateHonorariumDto)),
  update: async (id, patch) => honorariumOf(await http.patch<HonorariumDto>(`/honoraria/${id}`, honorariumBody(patch))),
});

export type SrCommission = { id: string; period: string; employee: string; netTotal: number; percent: number; amount: number; date: string };
const srCommissionOf = (d: SrCommissionDto): SrCommission => ({ id: d.id, period: d.period, employee: d.employee, netTotal: toTaka(d.netTotal), percent: d.percent, amount: toTaka(d.amount), date: d.date });

export const srCommissions = createApiCollection<SrCommission>('sr-commissions', {
  list: async (page, limit) => {
    const p = await http.get<Page<SrCommissionDto>>('/sr-commissions', { page, limit });
    return { ...p, items: p.items.map(srCommissionOf) };
  },
});

export const EMPLOYEE_TYPES = ['Permanent', 'Contract', 'Part Time', 'Daily Wages'];
export const DESIGNATIONS = ['Manager', 'Administrator', 'Marketer', 'Accounts Officer', 'IT Support', 'Sales Officer', 'Sales Man'];
export const MARITAL = ['Single', 'Married', 'Divorced', 'Widowed'];
export const BLOOD = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
export const GENDERS = ['Male', 'Female', 'Other'];
export const RELIGIONS = ['Islam', 'Hinduism', 'Christianity', 'Buddhism', 'Other'];
export const PAY_MODES = ['Cash', 'Bank', 'bKash', 'Nagad', 'Rocket'];
export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
