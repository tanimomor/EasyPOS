import { isoDate } from '@/shared/lib/format';
import { formatFixed } from '@/shared/lib/format';
import { RecordForm, type Draft, type Section } from '@/shared/ui/record-form';
import { MONTHS, salarySettings, type SalarySetting } from '../employee-data';
import { useEmployees } from '../employees-store';

const n = (v: unknown) => Number(v) || 0;

export function SalarySettingPage() {
  const people = useEmployees();
  const saved = salarySettings.useRows((s) => s.rows);
  const month = MONTHS[new Date().getMonth()]!;

  const derive = (d: Draft): Draft => {
    const person = people.find((p) => p.id === d.employeeId);
    const base = person ? { employeeName: person.name, designation: person.designation, ...(n(d.basic) === 0 && person.salary !== '' ? { basic: person.salary } : {}) } : { employeeName: '', designation: '' };
    const merged: Draft = { ...d, ...base };
    const total = n(merged.basic) + n(merged.overTimeAmount);
    return { ...merged, totalSalary: total, grandTotal: Math.max(0, total - n(merged.absentAmount)) };
  };

  const sections = (d: Draft): Section[] => [
    {
      cols: 2,
      fields: [
        { key: 'date', label: 'Date', kind: 'date', required: true },
        { key: 'month', label: 'Month', kind: 'select', options: MONTHS },
        { key: 'settingType', label: 'Setting Type', kind: 'select', options: ['Salary Setting', 'Bonus'] },
        { key: 'employeeType', label: 'Employee Type', kind: 'select', options: ['Permanent', 'Contract', 'Part Time', 'Daily Wages'] },
        { key: 'employeeId', label: 'Search Employee', kind: 'select', options: people.map((p) => ({ value: p.id, label: `${p.ref} - ${p.name}` })) },
        { key: 'employeeName', label: 'Employee Name', kind: 'readonly' },
        { key: 'designation', label: 'Designation', kind: 'readonly' },
        { key: 'basic', label: 'Basic Salary', kind: 'number' },
        { key: 'overTime', label: 'Over Time', kind: 'number' },
        { key: 'overTimeAmount', label: 'Over Time Amount', kind: 'number' },
        { key: 'totalSalary', label: 'Total Salary', kind: 'readonly' },
        { key: 'absent', label: 'Absent', kind: 'number' },
        { key: 'absentAmount', label: 'Absent Amount', kind: 'number' },
        { key: 'grandTotal', label: 'Grand Total Salary', kind: 'readonly' },
        { key: 'all', label: 'Apply to All Employees of This Type', kind: 'check' },
      ],
    },
  ];

  return (
    <RecordForm<SalarySetting>
      title="Employee Salary Settings"
      description="Manage employee salary details and records efficiently."
      breadcrumb={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Salary Configuration' }]}
      collection={salarySettings}
      noun="Salary setting for"
      refKey="employeeName"
      listPath="/employee/salary-configuration"
      print={false}
      listLabel="View"
      submitLabel="Submit"
      sections={sections}
      derive={derive}
      validate={(d) => (!d.all && d.employeeId === '' ? 'Search Employee is required.' : null)}
      blank={() => ({ date: isoDate(), month, settingType: '', employeeType: '', employeeId: '', employeeName: '', designation: '', basic: 0, overTime: 0, overTimeAmount: 0, totalSalary: 0, absent: 0, absentAmount: 0, grandTotal: 0, all: false })}
      aside={
        <section className="card table-card">
          <header className="card__head">
            <strong>List of items</strong>
          </header>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Month</th>
                  <th className="num">Grand Total</th>
                  <th>Setting Type</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {saved.length === 0 && (
                  <tr>
                    <td colSpan={5} className="table__empty">
                      No salary setting yet.
                    </td>
                  </tr>
                )}
                {saved.map((s) => (
                  <tr key={s.id}>
                    <td>{s.employeeName || 'All employees'}</td>
                    <td>{s.month}</td>
                    <td className="num">{formatFixed(s.grandTotal)}</td>
                    <td>{s.settingType}</td>
                    <td>{s.date}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      }
    />
  );
}
