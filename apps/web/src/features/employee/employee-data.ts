import { createCollection } from '@/shared/lib/local-collection';

/** Every collection of Employee lives here, so moving a screen to the API changes this file only. */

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
export const salarySettings = createCollection<SalarySetting>('employee-salary-settings');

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
export const salaryPayments = createCollection<SalaryPayment>('employee-salary-payments');

export type Attendance = { id: string; date: string; marks: Record<string, 'P' | 'A' | 'L'> };
export const attendances = createCollection<Attendance>('employee-attendance');

export type WagesItem = { id: string; code: string; name: string; price: number | ''; active: boolean; entry: string };
export const wagesItems = createCollection<WagesItem>('wages-items');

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
export const honoraria = createCollection<Honorarium>('honoraria');

export type SrCommission = { id: string; period: string; employee: string; netTotal: number; percent: number; amount: number; date: string };
export const srCommissions = createCollection<SrCommission>('sr-commissions');

export const EMPLOYEE_TYPES = ['Permanent', 'Contract', 'Part Time', 'Daily Wages'];
export const DESIGNATIONS = ['Manager', 'Administrator', 'Marketer', 'Accounts Officer', 'IT Support', 'Sales Officer', 'Sales Man'];
export const MARITAL = ['Single', 'Married', 'Divorced', 'Widowed'];
export const BLOOD = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
export const GENDERS = ['Male', 'Female', 'Other'];
export const RELIGIONS = ['Islam', 'Hinduism', 'Christianity', 'Buddhism', 'Other'];
export const PAY_MODES = ['Cash', 'Bank', 'bKash', 'Nagad', 'Rocket'];
export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
