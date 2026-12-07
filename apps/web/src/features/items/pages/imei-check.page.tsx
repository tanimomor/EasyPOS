import type { ImeiDto } from '@easypos/shared';
import { Repeat } from 'lucide-react';
import { useState } from 'react';
import { messageOf } from '@/shared/api/http';
import { usePaged } from '@/shared/lib/use-paged';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { DataTable } from '@/shared/ui/data-table';
import { Field, TextInput } from '@/shared/ui/field';
import { PageHeader } from '@/shared/ui/page-header';
import { SearchBox } from '@/shared/ui/scan-input';
import { toast, toastError } from '@/shared/ui/toast';
import { imeisApi } from '../items-api';

/** "Search Serial IMEI Here": type part of a serial, choose one of the few matches. */
function SerialPicker({ onSelect }: { onSelect: (r: ImeiDto) => void }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<ImeiDto[]>([]);
  const [problem, setProblem] = useState('');

  const search = (text: string) => {
    setQuery(text);
    setProblem('');
    if (!text.trim()) return setResults([]);
    imeisApi
      .list({ page: 1, limit: 8, search: text.trim() })
      .then((p) => setResults(p.items))
      .catch((err) => setProblem(messageOf(err)));
  };

  return (
    <Field label="Search Serial IMEI Here">
      {(id) => (
        <div className="picker">
          <input id={id} className="input" placeholder="Type the serial number" value={query} onChange={(e) => search(e.target.value)} />
          {query.trim() && (
            <ul className="picker__list" role="listbox" aria-label="Matching serial numbers">
              {problem && <li className="picker__note" role="alert">{problem}</li>}
              {!problem && results.length === 0 && <li className="picker__note">No serial matches</li>}
              {results.map((r) => (
                <li key={r.id} role="option" aria-selected={false}>
                  <button
                    type="button"
                    onClick={() => {
                      setQuery('');
                      setResults([]);
                      onSelect(r);
                    }}
                  >
                    <b>{r.serial}</b>
                    <span className="muted">{r.itemCode}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </Field>
  );
}

export function ImeiCheckPage() {
  const [current, setCurrent] = useState<ImeiDto | null>(null);
  const [newImei, setNewImei] = useState('');
  const [busy, setBusy] = useState(false);
  const table = usePaged<ImeiDto>((p) => imeisApi.list(p));

  const change = async () => {
    if (!current) return toastError('Choose a serial number first.');
    if (busy) return;
    setBusy(true);
    try {
      const changed = await imeisApi.change(current.id, newImei);
      toast('IMEI changed.');
      setCurrent(changed);
      setNewImei('');
      table.reload();
    } catch (err) {
      toastError(messageOf(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader title="IMEI Check & Change in Software" />
      <div className="stack">
        <Card>
          <div className="grid grid--3 imei__form">
            <SerialPicker onSelect={setCurrent} />
            <Field label="Current IMEI">{(id) => <TextInput id={id} readOnly value={current?.serial ?? ''} />}</Field>
            <Field label="New IMEI">
              {(id) => (
                <div className="input-group">
                  <TextInput id={id} value={newImei} onChange={(e) => setNewImei(e.target.value)} />
                  <Button variant="success" disabled={busy} icon={<Repeat size={16} />} onClick={() => void change()}>
                    Change
                  </Button>
                </div>
              )}
            </Field>
          </div>
        </Card>
        <Card>
          <div className="stack">
            <Field label="Search Here">{(id) => <SearchBox id={id} label="Search Here" value={table.search} onChange={(v) => table.setSearch(v)} onSearch={(v) => table.setSearch(v, true)} />}</Field>
            <DataTable
              bare
              rows={table.rows}
              rowKey={(r) => r.id}
              empty="No IMEI found. Serial numbers are added by purchases."
              remote={{ ...table, onPage: table.setPage, onSize: table.setSize, onSearch: table.setSearch, onRetry: table.reload }}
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
