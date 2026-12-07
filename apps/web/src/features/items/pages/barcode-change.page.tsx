import type { BarcodeChangeDto } from '@easypos/shared';
import { Camera, Repeat } from 'lucide-react';
import { useState } from 'react';
import { messageOf } from '@/shared/api/http';
import { formatFixed } from '@/shared/lib/format';
import { usePaged } from '@/shared/lib/use-paged';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { DataTable } from '@/shared/ui/data-table';
import { Field, TextInput } from '@/shared/ui/field';
import { PageHeader } from '@/shared/ui/page-header';
import { notInDesign, toast, toastError } from '@/shared/ui/toast';
import { ItemPicker } from '../components/item-picker';
import { productsApi } from '../items-api';
import type { Item } from '../types';

export function BarcodeChangePage() {
  const [item, setItem] = useState<Item | null>(null);
  const [newCode, setNewCode] = useState('');
  const [busy, setBusy] = useState(false);
  const table = usePaged<BarcodeChangeDto>((p) => productsApi.barcodeChanges(p));

  const change = async () => {
    if (!item) return toastError('Choose an item first.');
    if (busy) return;
    setBusy(true);
    try {
      const line = await productsApi.changeCode(item.id, newCode);
      toast(`Barcode changed to ${line.newCode}.`);
      setItem({ ...item, code: line.newCode });
      setNewCode('');
      table.reload();
    } catch (err) {
      toastError(messageOf(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader title="Change Item Barcode" />
      <div className="stack">
        <Card>
          <div className="stack">
            <ItemPicker onSelect={setItem} />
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
                <Button variant="success" disabled={busy} icon={<Repeat size={16} />} onClick={() => void change()}>
                  Change Barcode
                </Button>
              </div>
            </div>
          </div>
        </Card>
        <Card>
          <DataTable
            rows={table.rows}
            rowKey={(r) => r.id}
            empty="No barcode has been changed yet"
            remote={{ ...table, onPage: table.setPage, onSize: table.setSize, onSearch: table.setSearch, onRetry: table.reload }}
            columns={[
              { header: 'Item Code', cell: (r) => <span className="code">{r.newCode}</span> },
              { header: 'Item Name', cell: (r) => r.itemName },
              { header: 'First ICode', cell: (r) => <span className="code">{r.firstCode}</span> },
              { header: 'Previous ICode', cell: (r) => <span className="code">{r.previousCode}</span> },
              { header: 'New ICode', cell: (r) => <span className="code">{r.newCode}</span> },
              { header: 'Entry By', cell: (r) => r.entryBy },
              { header: 'Branch Name', cell: (r) => r.branch },
            ]}
          />
        </Card>
      </div>
    </>
  );
}
