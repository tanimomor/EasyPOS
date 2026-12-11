import { z } from 'zod';
import { dateSchema } from '../clients/client.dto';
import { idSchema } from '../common/ids';
import { paginationQuerySchema } from '../common/pagination.dto';
import { priceSchema } from '../products/product.dto';

const text = (max: number) => z.string().trim().max(max);

/** ---- Wages Items (the honorarium catalogue) ---- */
const wagesItemPlain = { name: z.string().trim().min(1, 'Item Name is required').max(160), price: priceSchema, active: z.boolean() };
export const createWagesItemSchema = z.object({ ...wagesItemPlain, price: wagesItemPlain.price.default(0), active: wagesItemPlain.active.default(true) });
export type CreateWagesItemDto = z.infer<typeof createWagesItemSchema>;
export const updateWagesItemSchema = z.object(wagesItemPlain).partial();
export type UpdateWagesItemDto = z.infer<typeof updateWagesItemSchema>;
export interface WagesItemDto extends CreateWagesItemDto {
  id: string;
  code: string;
  entry: string;
  createdAt: string;
}
export const wagesItemListQuerySchema = paginationQuerySchema.extend({ search: z.string().trim().max(100).optional() });
export type WagesItemListQuery = z.infer<typeof wagesItemListQuerySchema>;
export const wagesItemIdParams = z.object({ id: idSchema });

/** ---- Honorarium (lines of wages items paid to one employee) ---- */
export const honorariumLineSchema = z.object({ itemId: text(40), name: text(160), qty: z.number().min(0.001, 'Qty must be more than zero'), price: priceSchema });
export type HonorariumLineDto = z.infer<typeof honorariumLineSchema>;
export interface HonorariumLineOutDto extends HonorariumLineDto {
  amount: number;
}
const honorariumPlain = { date: dateSchema, employeeId: idSchema, remarks: text(300), lines: z.array(honorariumLineSchema).min(1, 'Add at least one item') };
export const createHonorariumSchema = z.object({ ...honorariumPlain, remarks: honorariumPlain.remarks.default('') });
export type CreateHonorariumDto = z.infer<typeof createHonorariumSchema>;
export const updateHonorariumSchema = z.object(honorariumPlain).partial();
export type UpdateHonorariumDto = z.infer<typeof updateHonorariumSchema>;
export interface HonorariumDto {
  id: string;
  invoice: string;
  date: string;
  employeeId: string;
  employeeName: string;
  remarks: string;
  lines: HonorariumLineOutDto[];
  total: number;
  entry: string;
  createdAt: string;
}
export const honorariumListQuerySchema = paginationQuerySchema.extend({ search: z.string().trim().max(100).optional() });
export type HonorariumListQuery = z.infer<typeof honorariumListQuerySchema>;
export const honorariumIdParams = z.object({ id: idSchema });

/** ---- Salary Setting (a note of basic/overtime/absence worked out into a grand total) ---- */
const salarySettingPlain = {
  date: dateSchema,
  month: text(20),
  settingType: text(40),
  employeeType: text(40),
  employeeId: idSchema.nullable(),
  basic: priceSchema,
  overTime: z.number().min(0),
  overTimeAmount: priceSchema,
  absent: z.number().min(0),
  absentAmount: priceSchema,
  all: z.boolean(),
};
export const createSalarySettingSchema = z
  .object({
    ...salarySettingPlain,
    settingType: salarySettingPlain.settingType.default(''),
    employeeType: salarySettingPlain.employeeType.default(''),
    employeeId: salarySettingPlain.employeeId.default(null),
    basic: salarySettingPlain.basic.default(0),
    overTime: salarySettingPlain.overTime.default(0),
    overTimeAmount: salarySettingPlain.overTimeAmount.default(0),
    absent: salarySettingPlain.absent.default(0),
    absentAmount: salarySettingPlain.absentAmount.default(0),
    all: salarySettingPlain.all.default(false),
  })
  .refine((s) => s.all || s.employeeId !== null, { path: ['employeeId'], message: 'Search Employee is required.' });
export type CreateSalarySettingDto = z.infer<typeof createSalarySettingSchema>;
export interface SalarySettingDto extends CreateSalarySettingDto {
  id: string;
  employeeName: string;
  designation: string;
  /** basic + overTimeAmount, worked out, never typed. */
  totalSalary: number;
  /** totalSalary less absentAmount, floored at zero. */
  grandTotal: number;
  createdAt: string;
}
export const salarySettingListQuerySchema = paginationQuerySchema.extend({});
export type SalarySettingListQuery = z.infer<typeof salarySettingListQuerySchema>;

/** ---- Salary Payment (a disbursement against an employee's opening balance) ---- */
export const SALARY_PAY_MODES = ['Cash', 'Bank', 'bKash', 'Nagad', 'Rocket'] as const;
const salaryPaymentPlain = { date: dateSchema, employeeId: idSchema, amount: priceSchema.refine((n) => n > 0, 'Amount must be more than zero.'), payMode: z.enum(SALARY_PAY_MODES), note: text(300), sms: z.boolean() };
export const createSalaryPaymentSchema = z.object({ ...salaryPaymentPlain, payMode: salaryPaymentPlain.payMode.default('Cash'), note: salaryPaymentPlain.note.default(''), sms: salaryPaymentPlain.sms.default(false) });
export type CreateSalaryPaymentDto = z.infer<typeof createSalaryPaymentSchema>;
export const updateSalaryPaymentSchema = z.object(salaryPaymentPlain).partial();
export type UpdateSalaryPaymentDto = z.infer<typeof updateSalaryPaymentSchema>;
export interface SalaryPaymentDto extends CreateSalaryPaymentDto {
  id: string;
  invoice: string;
  employeeName: string;
  mobile: string;
  address: string;
  entry: string;
  createdAt: string;
}
export const salaryPaymentListQuerySchema = paginationQuerySchema.extend({});
export type SalaryPaymentListQuery = z.infer<typeof salaryPaymentListQuerySchema>;
export const salaryPaymentIdParams = z.object({ id: idSchema });

/** ---- Attendance (one row per date, P/A/L per employee) ---- */
export const attendanceMarkSchema = z.enum(['P', 'A', 'L']);
export const createAttendanceSchema = z.object({ date: dateSchema, marks: z.record(z.string(), attendanceMarkSchema) });
export type CreateAttendanceDto = z.infer<typeof createAttendanceSchema>;
export const updateAttendanceSchema = z.object({ marks: z.record(z.string(), attendanceMarkSchema) });
export type UpdateAttendanceDto = z.infer<typeof updateAttendanceSchema>;
export interface AttendanceDto extends CreateAttendanceDto {
  id: string;
  createdAt: string;
}
export const attendanceListQuerySchema = paginationQuerySchema.extend({});
export type AttendanceListQuery = z.infer<typeof attendanceListQuerySchema>;
export const attendanceIdParams = z.object({ id: idSchema });

/** ---- SR Sales Commission (read only so far: no entry screen exists for it yet) ---- */
export interface SrCommissionDto {
  id: string;
  period: string;
  employee: string;
  netTotal: number;
  percent: number;
  amount: number;
  date: string;
  createdAt: string;
}
export const srCommissionListQuerySchema = paginationQuerySchema.extend({});
export type SrCommissionListQuery = z.infer<typeof srCommissionListQuerySchema>;
