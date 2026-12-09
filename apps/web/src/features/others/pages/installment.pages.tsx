import { useState } from 'react';
import { formatFixed, isoDate } from '@/shared/lib/format';
import { Button } from '@/shared/ui/button';
import { RecordForm, type Draft } from '@/shared/ui/record-form';
import { dateCell, mutedCell, RecordList, statusPill } from '@/shared/ui/record-list';
import { installments, type Installment } from '../others-data';

const n = (v: unknown) => Number(v) || 0;

export function InstallmentEntryPage() {
  return (
    <RecordForm<Installment>
      title="Installment Entry"
      description="Add Installment Details"
      collection={installments}
      refPrefix="INST"
      refKey="installmentId"
      noun="Installment"
      listPath="/others/installment-list"
      listLabel="List"
      submitLabel="Save"
      print={false}
      blank={(ref) => ({ installmentId: ref, invoice: '', clientName: '', mobile: '', total: '', down: '', remaining: 0, type: '', date: isoDate(), amount: '', count: '', paid: 0, reminder: false, complete: false, endedBy: '', endedDate: '' })}
      derive={(d: Draft) => ({ ...d, remaining: Math.max(0, n(d.total) - n(d.down)) })}
      validate={(d) => (n(d.amount) > 0 && n(d.count) > 0 ? null : 'Installment Amount and Total Installment Count must be more than zero.')}
      sections={[
        {
          cols: 2,
          fields: [
            { key: 'installmentId', label: 'Installment ID', kind: 'readonly', required: true },
            { key: 'invoice', label: 'Search Sales Invoice', required: true, placeholder: 'Search Sales Invoice (Invoice No, Client ID, Name, Mobile)' },
            { key: 'clientName', label: 'Client Name' },
            { key: 'total', label: 'Invoice Total', kind: 'number' },
          ],
        },
        {
          cols: 4,
          fields: [
            { key: 'down', label: 'Down Payment', kind: 'number' },
            { key: 'remaining', label: 'Remaining Amount', kind: 'readonly' },
            { key: 'type', label: 'Installment Type', kind: 'select', required: true, options: ['Weekly', 'Monthly', 'Quarterly', 'Yearly'] },
            { key: 'date', label: 'Installment Date', kind: 'date', required: true },
            { key: 'amount', label: 'Installment Amount', kind: 'number', required: true },
            { key: 'count', label: 'Total Installment Count', kind: 'number', required: true },
          ],
        },
        {
          cols: 2,
          fields: [
            { key: 'reminder', label: 'Enable Reminder', kind: 'check' },
            { key: 'complete', label: 'Installment Complete', kind: 'check', hint: 'Tick when the customer has fully paid all installments.' },
            { key: 'endedBy', label: 'Ended By', placeholder: 'Enter name' },
            { key: 'endedDate', label: 'Ended Date', kind: 'date' },
          ],
        },
      ]}
    />
  );
}

const STATUSES = ['All', 'Running', 'Complete'];

export function InstallmentListPage() {
  const [status, setStatus] = useState('All');
  const state = (i: Installment) => (i.complete || (n(i.count) > 0 && i.paid >= n(i.count)) ? 'Complete' : 'Running');
  return (
    <RecordList<Installment>
      title="Installment List"
      description="Manage your Installments"
      collection={installments}
      addLabel="Add New Installment"
      addPath="/others/installment"
      dateOf={(i) => i.date}
      textOf={(i) => `${i.clientName} ${i.mobile} ${i.installmentId} ${i.invoice}`}
      where={(i) => status === 'All' || state(i) === status}
      above={
        <section className="card">
          <div className="card__body row">
            <span className="muted">Filter by Status:</span>
            {STATUSES.map((s) => (
              <Button key={s} small variant={status === s ? 'dark' : 'brand-outline'} aria-pressed={status === s} onClick={() => setStatus(s)}>
                {s}
              </Button>
            ))}
          </div>
        </section>
      }
      columns={[
        { header: 'Client Name', cell: (i) => i.clientName, text: (i) => i.clientName },
        { header: 'Mobile', cell: (i) => mutedCell(i.mobile) },
        { header: 'Total', numeric: true, cell: (i) => formatFixed(n(i.total)) },
        { header: 'Down', numeric: true, cell: (i) => formatFixed(n(i.down)) },
        { header: 'Remaining', numeric: true, cell: (i) => formatFixed(i.remaining) },
        { header: 'Type', cell: (i) => mutedCell(i.type) },
        { header: 'Inst. Date', cell: (i) => dateCell(i.date) },
        { header: 'Status', cell: (i) => statusPill(state(i), state(i) === 'Complete' ? 'green' : 'yellow') },
        { header: 'Progress', cell: (i) => mutedCell(`${i.paid} / ${i.count}`) },
        { header: 'Inst. Amount', numeric: true, cell: (i) => formatFixed(n(i.amount)) },
        { header: 'Count', numeric: true, cell: (i) => n(i.count) },
        { header: 'Reminder', cell: (i) => mutedCell(i.reminder ? 'On' : 'Off') },
        { header: 'Installment ID', cell: (i) => mutedCell(i.installmentId) },
        { header: 'Invoice No', cell: (i) => mutedCell(i.invoice) },
      ]}
    />
  );
}
