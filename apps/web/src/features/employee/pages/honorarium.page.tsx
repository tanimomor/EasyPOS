import { useState } from 'react';
import { isoDate } from '@/shared/lib/format';
import { AddCut, LinesForm } from '@/shared/ui/lines-form';
import { Field, NumberInput, Select } from '@/shared/ui/field';
import { toastError } from '@/shared/ui/toast';
import { honoraria, wagesItems, type Honorarium } from '../employee-data';
import { useEmployees } from '../employees-store';

export function HonorariumPage() {
  const people = useEmployees();
  const items = wagesItems.useRows((s) => s.rows).filter((i) => i.active);
  const [itemId, setItemId] = useState('');
  const [qty, setQty] = useState<number | ''>('');
  const [price, setPrice] = useState<number | ''>('');
  const pick = (id: string) => {
    setItemId(id);
    const i = items.find((x) => x.id === id);
    if (i) setPrice(Number(i.price));
  };

  return (
    <LinesForm<Honorarium>
      title="Honorarium Entry"
      description="Add Employee Honorarium"
      collection={honoraria}
      refPrefix="WG"
      noun="Honorarium"
      listPath="/honorarium/view"
      totals="count"
      priceKey="price"
      derive={(d) => ({ ...d, employeeName: people.find((p) => p.id === d.employeeId)?.name ?? '' })}
      blank={(ref) => ({ invoice: ref, date: isoDate(), employeeId: '', employeeName: '', remarks: '', entry: 'Demo' })}
      header={(d) => [
        {
          cols: 3,
          fields: [
            { key: 'invoice', label: 'Invoice Number', kind: 'readonly' },
            { key: 'date', label: 'Date', kind: 'date', required: true },
            {
              key: 'employeeId',
              label: 'Search Employee',
              kind: 'select',
              required: true,
              options: people.map((p) => ({ value: p.id, label: `${p.ref} - ${p.name}` })),
              hint: d.employeeId ? `Mobile: ${people.find((p) => p.id === d.employeeId)?.mobile ?? ''}` : undefined,
            },
          ],
        },
      ]}
      entry={(add) => {
        const item = items.find((i) => i.id === itemId);
        return (
          <div className="stack">
            <div className="grid grid--3">
              <Field label="Search item">{(id) => <Select id={id} placeholder="Select" value={itemId} options={items.map((i) => ({ value: i.id, label: `${i.code} - ${i.name}` }))} onChange={(e) => pick(e.target.value)} />}</Field>
              <Field label="Qty">{(id) => <NumberInput id={id} min={0} value={qty} onChange={(e) => setQty(e.target.value === '' ? '' : Number(e.target.value))} />}</Field>
              <Field label="Price">{(id) => <NumberInput id={id} min={0} value={price} onChange={(e) => setPrice(e.target.value === '' ? '' : Number(e.target.value))} />}</Field>
            </div>
            <AddCut
              onAdd={() => {
                if (!item) return toastError('Search item is required.');
                if (!(Number(qty) > 0)) return toastError('Qty must be more than zero.');
                add({ itemId: item.code, name: item.name, qty: Number(qty), price: Number(price) || 0, amount: Number(qty) * (Number(price) || 0) });
                setItemId('');
                setQty('');
                setPrice('');
              }}
              onCut={() => {
                setItemId('');
                setQty('');
                setPrice('');
              }}
            />
          </div>
        );
      }}
      columns={[
        { key: 'itemId', label: 'Item ID' },
        { key: 'name', label: 'Item Name' },
        { key: 'qty', label: 'Qty', numeric: true },
        { key: 'price', label: 'Price', numeric: true },
        { key: 'amount', label: 'Total Amount', numeric: true },
      ]}
      footer={[{ cols: 1, fields: [{ key: 'remarks', label: 'Remarks' }] }]}
    />
  );
}
