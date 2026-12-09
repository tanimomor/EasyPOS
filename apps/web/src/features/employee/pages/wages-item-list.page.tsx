import { formatNumber } from '@/shared/lib/format';
import { mutedCell, RecordList, statusPill } from '@/shared/ui/record-list';
import { wagesItems, type WagesItem } from '../employee-data';

export function WagesItemListPage() {
  return (
    <RecordList<WagesItem>
      title="Honorarium Items"
      description="Manage your honorarium items"
      collection={wagesItems}
      addLabel="Add Item"
      addPath="/honorarium/add-items"
      remove
      textOf={(i) => `${i.name} ${i.code}`}
      columns={[
        { header: 'Item Name', cell: (i) => i.name, text: (i) => i.name },
        { header: 'Item Code', cell: (i) => <span className="code code--danger">{i.code}</span> },
        { header: 'Price', cell: (i) => formatNumber(Number(i.price)) },
        { header: 'Status', cell: (i) => (i.active ? statusPill('Active') : statusPill('Inactive', 'neutral')) },
        { header: 'Entry', cell: (i) => mutedCell(i.entry) },
      ]}
    />
  );
}
