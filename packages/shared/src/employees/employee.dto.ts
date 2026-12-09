import { z } from 'zod';
import { idSchema } from '../common/ids';
import { paginationQuerySchema } from '../common/pagination.dto';
import { priceSchema } from '../products/product.dto';
import { dateSchema } from '../clients/client.dto';

const text = (max: number) => z.string().trim().max(max);
const optionalDate = dateSchema.or(z.literal(''));

export const EMPLOYEE_TYPES = ['Permanent', 'Contract', 'Part Time', 'Daily Wages'] as const;

/**
 * The fields of an employee, with no defaults: a change that leaves a field out must keep it.
 * Money is whole poisha, like everywhere.
 */
const plain = {
  name: z.string().trim().min(1, 'Employee Name is required').max(160),
  date: dateSchema,
  type: text(40),
  district: text(60),
  thana: text(60),
  fatherName: text(160),
  motherName: text(160),
  birthDate: dateSchema,
  marital: text(20),
  blood: text(5),
  gender: text(20),
  religion: text(30),
  presentAddress: text(300),
  permanentAddress: text(300),
  mobile: z.string().trim().max(15).regex(/^(\+?[0-9]{6,15})?$/, 'Mobile must be 6 to 15 digits'),
  nid: text(30),
  email: z.string().trim().max(160).email('Email is not valid').or(z.literal('')),
  /** The address of a picture already saved with `POST /files/images`. */
  imageUrl: text(500),
  designation: text(80),
  workingHours: z.number().int('Working Hours must be a whole number').min(1, 'Working Hours is required').max(24, 'Working Hours cannot be more than 24'),
  salary: priceSchema.refine((n) => n > 0, 'Present Salary is required'),
  conveyance: priceSchema,
  iftar: priceSchema,
  eidBonus: priceSchema,
  increment: text(40),
  prevCompany: text(160),
  prevCompanyAddress: text(300),
  prevDesignation: text(80),
  prevSalary: priceSchema,
  joinDate: optionalDate,
  endDate: optionalDate,
  /** What the shop owes the employee when they start; payments reduce it. */
  openingBalance: priceSchema,
  active: z.boolean(),
  autoSalary: z.boolean(),
};

/** A new employee: what is left out gets its usual value. */
export const createEmployeeSchema = z
  .object({
    ...plain,
    type: plain.type.default(''),
    district: plain.district.default(''),
    thana: plain.thana.default(''),
    fatherName: plain.fatherName.default(''),
    motherName: plain.motherName.default(''),
    marital: plain.marital.default(''),
    blood: plain.blood.default(''),
    gender: plain.gender.default(''),
    religion: plain.religion.default(''),
    presentAddress: plain.presentAddress.default(''),
    permanentAddress: plain.permanentAddress.default(''),
    mobile: plain.mobile.default(''),
    nid: plain.nid.default(''),
    email: plain.email.default(''),
    imageUrl: plain.imageUrl.default(''),
    designation: plain.designation.default(''),
    conveyance: plain.conveyance.default(0),
    iftar: plain.iftar.default(0),
    eidBonus: plain.eidBonus.default(0),
    increment: plain.increment.default(''),
    prevCompany: plain.prevCompany.default(''),
    prevCompanyAddress: plain.prevCompanyAddress.default(''),
    prevDesignation: plain.prevDesignation.default(''),
    prevSalary: plain.prevSalary.default(0),
    joinDate: plain.joinDate.default(''),
    endDate: plain.endDate.default(''),
    openingBalance: plain.openingBalance.default(0),
    active: plain.active.default(true),
    autoSalary: plain.autoSalary.default(false),
  }).refine((e) => !e.endDate || !e.joinDate || e.endDate >= e.joinDate, { path: ['endDate'], message: 'End Date is before the Join Date' });
export type CreateEmployeeDto = z.infer<typeof createEmployeeSchema>;

/** Change some fields. The employee ID never changes. */
export const updateEmployeeSchema = z.object(plain).partial();
export type UpdateEmployeeDto = z.infer<typeof updateEmployeeSchema>;

export interface EmployeeDto extends CreateEmployeeDto {
  id: string;
  /** "EMP-202612.1.1" */
  code: string;
  entry: string;
  createdAt: string;
}

export const employeeListQuerySchema = paginationQuerySchema.extend({
  /** Looks in name, employee ID, mobile and designation. */
  search: z.string().trim().max(100).optional(),
  active: z.enum(['true', 'false']).optional(),
});
export type EmployeeListQuery = z.infer<typeof employeeListQuerySchema>;

export const employeeIdParams = z.object({ id: idSchema });
