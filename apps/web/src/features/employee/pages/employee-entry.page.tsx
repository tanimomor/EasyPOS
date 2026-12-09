import { isoDate } from '@/shared/lib/format';
import { useListOptions } from '@/shared/lib/list-options-store';
import { RecordForm, type Draft, type Section } from '@/shared/ui/record-form';
import { BLOOD, DESIGNATIONS, EMPLOYEE_TYPES, GENDERS, MARITAL, RELIGIONS, employees, type Employee } from '../employee-data';

const opts = (xs: string[]) => xs;

export function EmployeeEntryPage() {
  const { names } = useListOptions();
  const today = isoDate();
  const sections = (d: Draft): Section[] => [
    {
      fields: [
        { key: 'ref', label: 'Employee ID', kind: 'readonly', required: true },
        { key: 'name', label: 'Employee Name', required: true },
        { key: 'date', label: 'Date', kind: 'date', required: true },
        { key: 'type', label: 'Emplyee Type', kind: 'select', options: opts(EMPLOYEE_TYPES) },
        { key: 'district', label: 'Select District', kind: 'select', options: names('district') },
        { key: 'thana', label: 'Thana', kind: 'select', options: names('thana', String(d.district || '') || undefined) },
      ],
    },
    {
      fields: [
        { key: 'fatherName', label: "Father's Name" },
        { key: 'motherName', label: "Mother's Name" },
        { key: 'birthDate', label: 'Date of Birth', kind: 'date', required: true },
        { key: 'marital', label: 'Matrial Status', kind: 'select', options: MARITAL },
        { key: 'blood', label: 'Blood Group', kind: 'select', options: BLOOD },
        { key: 'gender', label: 'Gender', kind: 'select', options: GENDERS },
        { key: 'religion', label: 'Religion', kind: 'select', options: RELIGIONS },
        { key: 'presentAddress', label: 'Present Address' },
        { key: 'permanentAddress', label: 'Permanent Address' },
        { key: 'mobile', label: 'Mobile', kind: 'phone' },
        { key: 'nid', label: 'National ID' },
        { key: 'email', label: 'Email' },
        { key: 'image', label: 'Upload Image', kind: 'file', noPrint: true },
      ],
    },
    {
      fields: [
        { key: 'designation', label: 'Present Designation', kind: 'select', options: DESIGNATIONS },
        { key: 'workingHours', label: 'Working Hours', kind: 'number', required: true },
        { key: 'salary', label: 'Present Salary', kind: 'number', required: true },
        { key: 'conveyance', label: 'Conveyance Bill', kind: 'number' },
        { key: 'iftar', label: 'Ramadan Iftari Bill', kind: 'number' },
        { key: 'eidBonus', label: 'Eid Bonus', kind: 'number' },
        { key: 'increment', label: 'Increment Range', placeholder: 'e.g. 5% - 10%' },
        { key: 'prevCompany', label: 'Previous Company' },
        { key: 'prevCompanyAddress', label: 'Previous Company Address' },
        { key: 'prevDesignation', label: 'Previous Designation' },
        { key: 'prevSalary', label: 'Previous Salary', kind: 'number' },
        { key: 'joinDate', label: 'Join Date', kind: 'date' },
        { key: 'endDate', label: 'End Date', kind: 'date' },
        { key: 'opening', label: 'Opening Balance', kind: 'number' },
        { key: 'active', label: 'Active', kind: 'switch' },
        { key: 'autoSalary', label: 'Auto Salary', kind: 'switch' },
      ],
    },
  ];
  return (
    <RecordForm<Employee>
      title="Employee Entry"
      description="Add and manage employee information and records."
      collection={employees}
      refPrefix="EMP"
      noun="Employee"
      refKey="ref"
      listPath="/employee/list"
      sections={sections}
      blank={(ref) => ({
        ref, name: '', date: today, type: '', district: '', thana: '', fatherName: '', motherName: '', birthDate: today, marital: '', blood: '', gender: '', religion: '',
        presentAddress: '', permanentAddress: '', mobile: '', nid: '', email: '', image: '', designation: '', workingHours: '', salary: '', conveyance: '', iftar: '', eidBonus: '',
        increment: '', prevCompany: '', prevCompanyAddress: '', prevDesignation: '', prevSalary: '', joinDate: today, endDate: today, opening: 0, active: true, autoSalary: false, entry: 'Demo',
      })}
    />
  );
}
