import { Repeat } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { DataTable } from '@/shared/ui/data-table';
import { Field, Select, TextInput } from '@/shared/ui/field';
import { PageHeader } from '@/shared/ui/page-header';
import { SearchBox } from '@/shared/ui/scan-input';
import { toast, toastError } from '@/shared/ui/toast';
import { useItemsStore } from '../items-store';

export function ImeiCheckPage() {
  const { imeis, changeImei } = useItemsStore();
  const [selected, setSelected] = useState('');
  const [newImei, setNewImei] = useState('');
  const [query, setQuery] = useState('');
  const current = imeis.find((i) => i.id === selected);

  const q = query.trim().toLowerCase();
  const rows = q ? imeis.filter((i) => [i.serial, i.itemCode, i.purchaseInvoice, i.salesInvoice].some((t) => t.toLowerCase().includes(q))) : imeis;

  const change = () => {
    const r = changeImei(selected, newImei);
    if (!r.ok) return toastError(r.error);
    toast('IMEI changed.');
    setNewImei('');
  };

  return (
    <>
      <PageHeader title="IMEI Check & Change in Software" />
      <div className="stack">
        <Card>
          <div className="grid grid--3 imei__form">
            <Field label="Search Serial IMEI Here">
              {(id) => <Select id={id} placeholder="— Select serial —" value={selected} options={imeis.map((i) => ({ value: i.id, label: i.serial }))} onChange={(e) => setSelected(e.target.value)} />}
            </Field>
            <Field label="Current IMEI">{(id) => <TextInput id={id} readOnly value={current?.serial ?? ''} />}</Field>
            <Field label="New IMEI">
              {(id) => (
                <div className="input-group">
                  <TextInput id={id} value={newImei} onChange={(e) => setNewImei(e.target.value)} />
                  <Button variant="success" icon={<Repeat size={16} />} onClick={change}>Change</Button>
                </div>
              )}
            </Field>
          </div>
        </Card>
        <Card>
          <div className="stack">
            <Field label="Search Here">{(id) => <SearchBox id={id} label="Search Here" value={query} onChange={setQuery} onSearch={() => undefined} />}</Field>
            <DataTable
              bare
              rows={rows}
              rowKey={(r) => r.id}
              empty="No IMEI found"
              columns={[
                { header: 'Is Used', cell: (r) => (r.isUsed ? 'Yes' : 'No') },
                { header: 'Serial No.', cell: (r) => <span className="code">{r.serial}</span> },
                { header: 'iCode', cell: (r) => <span className="code">{r.itemCode}</span> },
                { header: 'Purchase Invoice', cell: (r) => <span className="link-brand">{r.purchaseInvoice}</span> },
                { header: 'Purchase Return', cell: (r) => r.purchaseReturn },
                { header: 'Sales Invoice', cell: (r) => <span className="link-success">{r.salesInvoice}</span> },
                { header: 'Sales Return', cell: (r) => r.salesReturn },
                { header: 'Damage Invoice', cell: (r) => r.damageInvoice },
              ]}
            />
          </div>
        </Card>
      </div>
    </>
  );
}
