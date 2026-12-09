import type { CreateEmployeeDto, EmployeeDto, NextInvoiceDto, Page } from '@easypos/shared';
import { http } from '@/shared/api/http';
import { toPoisha, toTaka } from '@/shared/lib/money';
import type { Employee } from './employee-data';

export const employeeOf = (d: EmployeeDto): Employee => ({
  id: d.id,
  ref: d.code,
  name: d.name,
  date: d.date,
  type: d.type,
  district: d.district,
  thana: d.thana,
  fatherName: d.fatherName,
  motherName: d.motherName,
  birthDate: d.birthDate,
  marital: d.marital,
  blood: d.blood,
  gender: d.gender,
  religion: d.religion,
  presentAddress: d.presentAddress,
  permanentAddress: d.permanentAddress,
  mobile: d.mobile,
  nid: d.nid,
  email: d.email,
  image: d.imageUrl,
  designation: d.designation,
  workingHours: d.workingHours,
  salary: toTaka(d.salary),
  conveyance: toTaka(d.conveyance),
  iftar: toTaka(d.iftar),
  eidBonus: toTaka(d.eidBonus),
  increment: d.increment,
  prevCompany: d.prevCompany,
  prevCompanyAddress: d.prevCompanyAddress,
  prevDesignation: d.prevDesignation,
  prevSalary: toTaka(d.prevSalary),
  joinDate: d.joinDate,
  endDate: d.endDate,
  opening: toTaka(d.openingBalance),
  active: d.active,
  autoSalary: d.autoSalary,
  entry: d.entry,
});

const money = (v: number | '') => toPoisha(Number(v) || 0);

/** What the Employee Entry form holds, as a request. A picture is not sent yet: it needs its own upload. */
export const bodyOf = (e: Omit<Employee, 'id' | 'ref' | 'entry' | 'image'>): CreateEmployeeDto => ({
  name: e.name,
  date: e.date,
  type: e.type,
  district: e.district,
  thana: e.thana,
  fatherName: e.fatherName,
  motherName: e.motherName,
  birthDate: e.birthDate,
  marital: e.marital,
  blood: e.blood,
  gender: e.gender,
  religion: e.religion,
  presentAddress: e.presentAddress,
  permanentAddress: e.permanentAddress,
  mobile: e.mobile,
  nid: e.nid,
  email: e.email,
  imageUrl: '',
  designation: e.designation,
  workingHours: Number(e.workingHours),
  salary: money(e.salary),
  conveyance: money(e.conveyance),
  iftar: money(e.iftar),
  eidBonus: money(e.eidBonus),
  increment: e.increment,
  prevCompany: e.prevCompany,
  prevCompanyAddress: e.prevCompanyAddress,
  prevDesignation: e.prevDesignation,
  prevSalary: money(e.prevSalary),
  joinDate: e.joinDate,
  endDate: e.endDate,
  openingBalance: money(e.opening),
  active: e.active,
  autoSalary: e.autoSalary,
});

export interface EmployeeQuery {
  page: number;
  limit: number;
  search?: string;
  active?: boolean;
}

export const employeesApi = {
  list: async (q: EmployeeQuery) => {
    const p = await http.get<Page<EmployeeDto>>('/employees', { ...q });
    return { ...p, items: p.items.map(employeeOf) };
  },
  get: async (id: string) => employeeOf(await http.get<EmployeeDto>(`/employees/${id}`)),
  nextCode: async () => (await http.get<NextInvoiceDto>('/employees/next-code')).invoiceNo,
  create: async (e: Parameters<typeof bodyOf>[0]) => employeeOf(await http.post<EmployeeDto>('/employees', bodyOf(e))),
  update: async (id: string, e: Parameters<typeof bodyOf>[0]) => {
    // A change keeps the picture the server has: only what is typed is sent.
    const { imageUrl: _keep, ...rest } = bodyOf(e);
    void _keep;
    return employeeOf(await http.patch<EmployeeDto>(`/employees/${id}`, rest));
  },
};
