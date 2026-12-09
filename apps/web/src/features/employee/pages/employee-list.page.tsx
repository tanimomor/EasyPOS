import { formatDate } from '@/shared/lib/format';
import { dateCell, mutedCell, printLines, RecordList, statusPill } from '@/shared/ui/record-list';
import { employees, type Employee } from '../employee-data';

export function EmployeeListPage() {
  return (
    <RecordList<Employee>
      title="Employee List"
      description="View, manage, and track all employees in your organization."
      breadcrumb={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Employee List' }]}
      collection={employees}
      addLabel="Add Employee"
      addPath="/employee"
      placeholder="Name / EID / Mobile / Designation"
      textOf={(e) => `${e.name} ${e.ref} ${e.mobile} ${e.designation}`}
      printRow={(e) => printLines(e.name, [['EID', e.ref], ['Designation', e.designation], ['Mobile', e.mobile], ['Joined', formatDate(e.joinDate)]])}
      columns={[
        { header: 'Name', cell: (e) => e.name, text: (e) => e.name },
        { header: 'Date', cell: (e) => dateCell(e.date) },
        { header: 'EID', cell: (e) => mutedCell(e.ref) },
        { header: 'Designation', cell: (e) => mutedCell(e.designation) },
        { header: 'Mobile', cell: (e) => mutedCell(e.mobile) },
        { header: 'Status', cell: (e) => (e.active ? statusPill('Active') : statusPill('Inactive', 'neutral')) },
        { header: 'Entry', cell: (e) => mutedCell(e.entry) },
      ]}
    />
  );
}
