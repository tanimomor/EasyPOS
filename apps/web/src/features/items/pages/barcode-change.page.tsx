import { Camera, Repeat } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { DataTable } from '@/shared/ui/data-table';
import { Field, TextInput } from '@/shared/ui/field';
import { PageHeader } from '@/shared/ui/page-header';
import { notInDesign, toast, toastError } from '@/shared/ui/toast';
import { formatFixed } from '@/shared/lib/format';
import { ItemPicker } from '../components/item-picker';
import { useItemsStore } from '../items-store';

export function BarcodeChangePage() {
  const { items, barcodeChanges, changeItemCode } = useItemsStore();
  const [itemId, setItemId] = useState('');
  const [newCode, setNewCode] = useState('');
  // Read the item again from the store so its code is the current one after a change.
  const item = items.find((i) => i.id === itemId);

  const change = () => {
    const r = changeItemCode(itemId, newCode);
    if (!r.ok) return toastError(r.error);
    toast(`Barcode changed to ${r.value.newCode}.`);
    setNewCode('');
  };

  return (
    <>
      <PageHeader title="Change Item Barcode" />
      <div className="stack">
        <Card>
          <div className="stack">
            <ItemPicker onSelect={(i) => setItemId(i.id)} />
            <div className="grid grid--3">
              <Field label="Item Name">{(id) => <TextInput id={id} readOnly value={item?.name ?? ''} />}</Field>
              <Field label="Current Item Code">{(id) => <TextInput id={id} readOnly value={item?.code ?? ''} />}</Field>
              <Field label="New Item Code">
                {(id) => (
                  <div className="input-group">
                    <TextInput id={id} value={newCode} onChange={(e) => setNewCode(e.target.value)} />
                    <Button variant="brand-outline" aria-label="Scan with camera" icon={<Camera size={16} />} onClick={() => notInDesign('Camera scanning')} />
                  </div>
                )}
              </Field>
            </div>
            <div className="grid grid--3 barcode__prices">
              <div>
                <p className="muted">Purchase Price</p>
                <p className="barcode__figure barcode__figure--brand">{item ? formatFixed(item.purchasePrice) : '0.00'}</p>
              </div>
              <div>
                <p className="muted">Sales Price</p>
                <p className="barcode__figure barcode__figure--success">{item ? formatFixed(item.salesPrice) : '0.00'}</p>
              </div>
              <div className="barcode__go">
                <Button variant="success" icon={<Repeat size={16} />} onClick={change}>Change Barcode</Button>
              </div>
            </div>
          </div>
        </Card>
        <Card>
          <DataTable
            rows={barcodeChanges}
            rowKey={(r) => r.id}
            columns={[
              { header: 'Item Code', cell: (r) => <span className="code">{r.itemCode}</span>, text: (r) => r.itemCode },
              { header: 'Item Name', cell: (r) => r.itemName, text: (r) => r.itemName },
              { header: 'First ICode', cell: (r) => <span className="code">{r.firstCode}</span>, text: (r) => r.firstCode },
              { header: 'Previous ICode', cell: (r) => <span className="code">{r.previousCode}</span>, text: (r) => r.previousCode },
              { header: 'New ICode', cell: (r) => <span className="code">{r.newCode}</span>, text: (r) => r.newCode },
              { header: 'Entry By', cell: (r) => r.entryBy, text: (r) => r.entryBy },
              { header: 'Branch Name', cell: (r) => r.branch, text: (r) => r.branch },
            ]}
          />
        </Card>
      </div>
    </>
  );
}
