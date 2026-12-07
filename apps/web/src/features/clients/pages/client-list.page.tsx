import { FileText, Plus, Printer, SquarePen } from 'lucide-react';
import { useMemo, useState } from 'react';
import { formatNumber } from '@/shared/lib/format';
import { esc, POPUP_BLOCKED, printDocument } from '@/shared/lib/print';
import { Button, ButtonLink } from '@/shared/ui/button';
import { DataTable, type Column } from '@/shared/ui/data-table';
import { Field, Select } from '@/shared/ui/field';
import { ListFilters, NO_FILTER, type Applied } from '@/shared/ui/list-filters';
import { PageHeader } from '@/shared/ui/page-header';
import { notInDesign, toastError } from '@/shared/ui/toast';
import { useClientsStore } from '../clients-store';
import { DISTRICTS, THANAS } from '../mock-data';
import type { Client } from '../types';

const ALL_THANAS = Object.values(THANAS).flat();

export function ClientListPage() {
  const { clients, roads } = useClientsStore();
  const [applied, setApplied] = useState<Applied>(NO_FILTER);
  const [thana, setThana] = useState('');
  const [district, setDistrict] = useState('');
  const [road, setRoad] = useState('');
  const [filters, setFilters] = useState({ thana: '', district: '', road: '' });
  // A new key starts the table again from page one, with its own search emptied.
  const [tableKey, setTableKey] = useState(0);

  const rows = useMemo(() => {
    const q = applied.text.trim().toLowerCase();
    return clients.filter((c) => {
      if (filters.thana && c.thana !== filters.thana) return false;
      if (filters.district && c.district !== filters.district) return false;
      if (filters.road && c.roadId !== filters.road) return false;
      return !q || [c.name, c.mobile, c.address, c.id].some((t) => t.toLowerCase().includes(q));
    });
  }, [clients, applied, filters]);

  const clear = () => {
    setThana('');
    setDistrict('');
    setRoad('');
    setFilters({ thana: '', district: '', road: '' });
    setTableKey((k) => k + 1);
  };

  const print = (c: Client) => {
    const body = `<h3>${esc(c.name)}</h3><p>${esc(c.id)}</p><p>${esc(c.mobile)}</p><p>${esc(c.address)}</p><p>Credit limit: ${c.creditLimit}</p>`;
    if (!printDocument(c.id, body)) toastError(POPUP_BLOCKED);
  };

  const columns: Column<Client>[] = [
    { header: '#', cell: (_c, n) => <span className="muted">{n + 1}</span> },
    { header: 'Client Name', cell: (c) => c.name, text: (c) => c.name },
    { header: 'Address', cell: (c) => <span className="muted">{c.address}</span>, text: (c) => c.address },
    { header: 'Mobile', cell: (c) => <span className="muted">{c.mobile}</span>, text: (c) => c.mobile },
    { header: 'Client ID', cell: (c) => <span className="code code--danger">{c.id}</span>, text: (c) => c.id },
    { header: 'Opening', cell: (c) => <span className="muted">{formatNumber(c.opening)}</span> },
    { header: 'Credit Limit', cell: (c) => <span className="muted">{formatNumber(c.creditLimit)}</span> },
    { header: 'Entry', cell: (c) => <span className="muted">{c.entry}</span> },
    {
      header: 'Action',
      cell: (c) => (
        <div className="table-actions">
          <Button small icon={<SquarePen size={16} />} aria-label={`Edit ${c.name}`} onClick={() => notInDesign('Edit client')} />
          <Button small icon={<Printer size={16} />} aria-label={`Print ${c.name}`} onClick={() => print(c)} />
          <Button small icon={<FileText size={16} />} aria-label={`Account of ${c.name}`} onClick={() => notInDesign('Client account')} />
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Client List"
        description="Manage your Client"
        actions={
          <ButtonLink variant="primary" to="/client/add" icon={<Plus size={16} />}>
            Add New Client
          </ButtonLink>
        }
      />
      <div className="stack">
        <ListFilters
          placeholder="Name / Mobile / Address / ID"
          showAll
          reset
          onApply={(a) => {
            setApplied(a);
            setFilters({ thana, district, road });
          }}
          onClear={clear}
        >
          <div className="grid grid--3">
            <Field label="Thana">{(id) => <Select id={id} value={thana} options={[{ value: '', label: 'All Thana' }, ...ALL_THANAS.map((t) => ({ value: t, label: t }))]} onChange={(e) => setThana(e.target.value)} />}</Field>
            <Field label="District">{(id) => <Select id={id} value={district} options={[{ value: '', label: 'All District' }, ...DISTRICTS.map((d) => ({ value: d, label: d }))]} onChange={(e) => setDistrict(e.target.value)} />}</Field>
            <Field label="Route">{(id) => <Select id={id} value={road} options={[{ value: '', label: 'All Route' }, ...roads.map((r) => ({ value: r.id, label: r.name }))]} onChange={(e) => setRoad(e.target.value)} />}</Field>
          </div>
        </ListFilters>
        <div className="card">
          <DataTable key={tableKey} columns={columns} rows={rows} rowKey={(c) => c.id} />
        </div>
      </div>
    </>
  );
}
