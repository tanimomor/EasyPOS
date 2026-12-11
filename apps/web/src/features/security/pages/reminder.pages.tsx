import { formatDate, isoDate } from '@/shared/lib/format';
import { RecordForm } from '@/shared/ui/record-form';
import { mutedCell, RecordList, statusPill } from '@/shared/ui/record-list';
import { reminders, type Reminder } from '../reminders-data';

/** Reminder Entry: a one-off or recurring reminder, with an amount and remarks. */
export function ReminderPage() {
  return (
    <RecordForm<Reminder>
      title="Reminder Entry"
      description="Add a reminder for the shop"
      collection={reminders}
      refPrefix="REM"
      refKey="invoiceNo"
      noun="Reminder"
      listPath="/security/reminder-list"
      listLabel="List"
      blank={(ref) => ({
        invoiceNo: ref,
        date: isoDate(),
        day: '',
        reminderType: 'Once',
        type: '',
        name: '',
        mobile: '',
        address: '',
        amount: 0,
        remarks: '',
        finished: false,
        entry: '',
        createdAt: '',
      })}
      sections={[
        { cols: 2, fields: [{ key: 'invoiceNo', label: 'Invoice Number', kind: 'readonly' }, { key: 'date', label: 'Date', kind: 'date', required: true }] },
        {
          cols: 3,
          fields: [
            { key: 'reminderType', label: 'Reminder Type', kind: 'select', options: ['Once', 'Daily', 'Weekly', 'Monthly'] },
            { key: 'type', label: 'Type', placeholder: 'e.g. Due Collection' },
            { key: 'amount', label: 'Amount', kind: 'number' },
          ],
        },
        { cols: 1, fields: [{ key: 'remarks', label: 'Remarks', kind: 'textarea', required: true }] },
        { cols: 1, fields: [{ key: 'finished', label: 'Mark as Finished', kind: 'check' }] },
      ]}
    />
  );
}

export function ReminderListPage() {
  return (
    <RecordList<Reminder>
      title="Reminder List"
      description="Every reminder, newest first"
      collection={reminders}
      addLabel="Add Reminder"
      addPath="/security/reminder-entry"
      dateOf={(r) => r.date}
      placeholder="Invoice no / name / remarks"
      textOf={(r) => `${r.invoiceNo} ${r.name} ${r.remarks}`}
      empty="No data available"
      columns={[
        { header: 'Invoice No', cell: (r) => r.invoiceNo },
        { header: 'Date', cell: (r) => formatDate(r.date) },
        { header: 'Type', cell: (r) => mutedCell(r.type) },
        { header: 'Name', cell: (r) => r.name },
        { header: 'Mobile', cell: (r) => mutedCell(r.mobile) },
        { header: 'Address', cell: (r) => mutedCell(r.address) },
        { header: 'Amount', cell: (r) => Number(r.amount).toFixed(2), numeric: true },
        { header: 'Reminder Type', cell: (r) => mutedCell(r.reminderType) },
        { header: 'Day', cell: (r) => mutedCell(r.day) },
        { header: 'Remarks', cell: (r) => mutedCell(r.remarks) },
        { header: 'Finished', cell: (r) => statusPill(r.finished ? 'Yes' : 'No', r.finished ? 'green' : 'neutral') },
      ]}
    />
  );
}
