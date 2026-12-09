import { formatFixed } from '@/shared/lib/format';
import { monthStart } from '@/shared/lib/local-collection';
import { dateCell, RecordList } from '@/shared/ui/record-list';
import { srCommissions, type SrCommission } from '../employee-data';

export function SrCommissionListPage() {
  return (
    <RecordList<SrCommission>
      title="SR Sales Commission List"
      description="Manage your SR Sales Commission entries"
      collection={srCommissions}
      addLabel="New"
      addPath="/employee/sr-commission"
      edit={false}
      remove
      dateOf={(c) => c.date}
      initial={{ text: '', from: monthStart(), to: '' }}
      textOf={(c) => `${c.employee} ${c.period}`}
      empty="No SR sales commission found."
      columns={[
        { header: 'Period', cell: (c) => c.period },
        { header: 'Employee (SR)', cell: (c) => c.employee, text: (c) => c.employee },
        { header: 'Net Total', numeric: true, cell: (c) => formatFixed(c.netTotal) },
        { header: 'Comission %', numeric: true, cell: (c) => c.percent },
        { header: 'Comission Amount', numeric: true, cell: (c) => formatFixed(c.amount) },
        { header: 'Entry Date', cell: (c) => dateCell(c.date) },
      ]}
    />
  );
}
