import { RecordForm } from '@/shared/ui/record-form';
import { wagesItems, type WagesItem } from '../employee-data';

export function WagesItemPage() {
  return (
    <RecordForm<WagesItem>
      title="Add Wages Item"
      description="Fill out details to register a wages items"
      breadcrumb={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Wages Items Entry' }]}
      collection={wagesItems}
      refKey="name"
      noun="Item"
      print={false}
      newButton={false}
      submitLabel="Submit Item"
      listLabel="View Item"
      listPath="/honorarium/view-items"
      blank={() => ({ code: `I${String(Date.now()).slice(-5)}`, name: '', price: 0, active: true, entry: 'Demo' })}
      sections={[
        {
          cols: 2,
          fields: [
            { key: 'code', label: 'Item Code', kind: 'readonly', required: true },
            { key: 'name', label: 'Item Name', required: true },
            { key: 'price', label: 'Price', kind: 'number', required: true },
            { key: 'active', label: 'Active', kind: 'check' },
          ],
        },
      ]}
    />
  );
}
