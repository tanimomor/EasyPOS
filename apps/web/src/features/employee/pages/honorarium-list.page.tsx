import { formatFixed } from '@/shared/lib/format';
import { dateCell, mutedCell, printLines, RecordList } from '@/shared/ui/record-list';
import { honoraria, type Honorarium } from '../employee-data';

export function HonorariumListPage() {
  return (
    <RecordList<Honorarium>
      title="Honorarium List"
      description="Manage all your Honorarium entries and transactions here."
      breadcrumb={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Honorarium List' }]}
      collection={honoraria}
      addLabel="New Honorarium Entry"
      addPath="/honorarium/add"
      dateOf={(h) => h.date}
      textOf={(h) => `${h.employeeName} ${h.invoice}`}
      printRow={(h) => printLines(h.invoice, [['Employee', h.employeeName], ['Total', formatFixed(h.total)], ['Date', h.date]])}
      columns={[
        { header: 'Employee', cell: (h) => h.employeeName, text: (h) => h.employeeName },
        { header: 'Invoice', cell: (h) => mutedCell(h.invoice) },
        { header: 'Date', cell: (h) => dateCell(h.date) },
        { header: 'Total', numeric: true, cell: (h) => formatFixed(h.total) },
        { header: 'Entry', cell: (h) => mutedCell(h.entry) },
      ]}
    />
  );
}
