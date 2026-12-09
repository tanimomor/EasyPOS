import { useState } from 'react';
import { formatDate, isoDate } from '@/shared/lib/format';
import { Button } from '@/shared/ui/button';
import { RecordForm } from '@/shared/ui/record-form';
import { mutedCell, RecordList } from '@/shared/ui/record-list';
import { ReportPicker, type ReportDef } from '@/shared/ui/report-picker';
import { ClientPicker } from '../components/client-picker';
import { shopVisits, type ShopVisit } from '../money-data';
import type { Client } from '../types';

const addDays = (iso: string, days: number) => {
  const [y, m, d] = iso.split('-').map(Number);
  return isoDate(new Date(y!, m! - 1, d! + days));
};

/** Shop Visit Information: a visit to a saved client or to a new shop (a prospect). */
export function ShopVisitPage() {
  const [client, setClient] = useState<Client | null>(null);
  return (
    <RecordForm<ShopVisit>
      title="Shop Visit Information"
      description="Record a shop / customer visit"
      brandTitle={false}
      guide={false}
      collection={shopVisits}
      refKey="name"
      noun="Visit to"
      listPath="/client/shop-visit-list"
      listLabel="List"
      print={false}
      submitLabel="Save"
      blank={() => ({ visitDate: isoDate(), clientType: 'Client', clientCode: '', name: '', mobile: '', address: '', visitedBy: 'Demo', followUp: '', purpose: '', remarks: '', entry: '', createdAt: '' })}
      onSaved={() => setClient(null)}
      lead={(d, set) => (
        <div className="stack">
          <div className="row" role="group" aria-label="Client Type">
            <span className="field__label">Client Type</span>
            {(['Client', 'New'] as const).map((t) => (
              <Button
                key={t}
                small
                variant={d.clientType === t ? 'primary' : 'brand-outline'}
                aria-pressed={d.clientType === t}
                onClick={() => {
                  set('clientType', t);
                  if (t === 'New') {
                    setClient(null);
                    set('clientCode', '');
                  }
                }}
              >
                {t}
              </Button>
            ))}
          </div>
          {d.clientType === 'Client' && (
            <ClientPicker
              kind="customer"
              label="Select Saved Client"
              value={client}
              onChange={(c) => {
                setClient(c);
                set('clientCode', c?.code ?? '');
                set('name', c?.name ?? '');
                set('mobile', c?.mobile ?? '');
                set('address', c?.address ?? '');
              }}
            />
          )}
        </div>
      )}
      sections={[
        {
          cols: 3,
          fields: [
            { key: 'visitDate', label: 'Visit Date', kind: 'date', required: true },
            { key: 'name', label: 'Client / Shop Name', required: true, placeholder: 'e.g. Rahim Store' },
            { key: 'mobile', label: 'Mobile', kind: 'phone', placeholder: '01xxxxxxxxx' },
            { key: 'address', label: 'Address' },
            { key: 'visitedBy', label: 'Visited By' },
            { key: 'followUp', label: 'Next Follow-up Date', kind: 'date' },
          ],
        },
        { cols: 2, fields: [{ key: 'purpose', label: 'Visit Purpose / Note', kind: 'textarea', placeholder: 'Why was this visit made?' }, { key: 'remarks', label: 'Remarks', kind: 'textarea', placeholder: 'Outcome / anything else' }] },
      ]}
    />
  );
}

export function ShopVisitListPage() {
  return (
    <RecordList<ShopVisit>
      title="Shop Visit List"
      description="Every visit made, newest first"
      collection={shopVisits}
      addLabel="New Visit"
      addPath="/client/shop-visit"
      remove
      dateOf={(v) => v.visitDate}
      initial={{ text: '', from: addDays(isoDate(), -29), to: isoDate() }}
      placeholder="Name / mobile / visited by / purpose"
      textOf={(v) => `${v.name} ${v.mobile} ${v.visitedBy} ${v.purpose}`}
      empty="No shop visits found."
      columns={[
        { header: 'Visit Date', cell: (v) => formatDate(v.visitDate) },
        { header: 'Type', cell: (v) => mutedCell(v.clientType) },
        { header: 'Client / Shop', cell: (v) => v.name, text: (v) => v.name },
        { header: 'Mobile', cell: (v) => mutedCell(v.mobile) },
        { header: 'Purpose', cell: (v) => mutedCell(v.purpose) },
        { header: 'Next Follow-up', cell: (v) => (v.followUp ? formatDate(v.followUp) : '') },
        { header: 'Visited By', cell: (v) => mutedCell(v.visitedBy) },
      ]}
    />
  );
}

const inside = (d: string, r: { from: string; to: string }) => (!r.from || d >= r.from) && (!r.to || d <= r.to);
const COLS = ['Visit Date', 'Type', 'Client / Shop', 'Mobile', 'Purpose', 'Next Follow-up', 'Visited By'];
const row = (v: ShopVisit) => [v.visitDate, v.clientType, v.name, v.mobile, v.purpose, v.followUp, v.visitedBy];
const SHOP_VISIT_REPORTS: ReportDef[] = [
  { id: 'date', label: 'Date Wise Visit (All)', run: (r) => ({ columns: COLS, rows: shopVisits.all().filter((v) => inside(v.visitDate, r)).sort((a, b) => a.visitDate.localeCompare(b.visitDate)).map(row) }) },
  { id: 'client', label: 'Client / Shop Wise (Visit History)', run: (r) => ({ columns: COLS, rows: shopVisits.all().filter((v) => inside(v.visitDate, r)).sort((a, b) => a.name.localeCompare(b.name) || a.visitDate.localeCompare(b.visitDate)).map(row) }) },
  { id: 'by', label: 'Visited By Wise', run: (r) => ({ columns: COLS, rows: shopVisits.all().filter((v) => inside(v.visitDate, r)).sort((a, b) => a.visitedBy.localeCompare(b.visitedBy)).map(row) }) },
  { id: 'new', label: 'New Shop (Prospect) Visits', run: (r) => ({ columns: COLS, rows: shopVisits.all().filter((v) => v.clientType === 'New' && inside(v.visitDate, r)).map(row) }) },
  { id: 'due', label: 'Follow-up Due (by Next Follow-up Date)', run: (r) => ({ columns: COLS, rows: shopVisits.all().filter((v) => v.followUp && inside(v.followUp, r)).sort((a, b) => a.followUp.localeCompare(b.followUp)).map(row) }) },
  {
    id: 'summary',
    label: 'Visited By Summary',
    run: (r) => {
      const xs = shopVisits.all().filter((v) => inside(v.visitDate, r));
      return { columns: ['Visited By', 'Visits', 'New Shops'], rows: [...new Set(xs.map((v) => v.visitedBy))].map((p) => [p, xs.filter((v) => v.visitedBy === p).length, xs.filter((v) => v.visitedBy === p && v.clientType === 'New').length]) };
    },
  },
];
export const ShopVisitReportPage = () => <ReportPicker title="Shop Visit Report" description="Shop / customer visits, follow-ups & visitor summary — all from one place." reports={SHOP_VISIT_REPORTS} backPath="/client/shop-visit-list" dateFilter defaultFrom="today" />;
