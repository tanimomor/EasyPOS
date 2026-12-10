import { formatFixed, isoDate } from '@/shared/lib/format';
import type { Collection } from '@/shared/lib/local-collection';
import { LinesForm, type LineColumn } from '@/shared/ui/lines-form';
import type { Draft, Section } from '@/shared/ui/record-form';
import { dateCell, mutedCell, printLines, RecordList } from '@/shared/ui/record-list';
import { CustomerSlot, LineEntry } from '../components/line-entry';
import { chalans, damages, quotations, transfers, type LineDoc } from '../others-data';

const blankDoc = (invoice: string): Draft => ({
  invoice, date: isoDate(), fromBranch: '', toBranch: '', clientCode: '', clientName: 'Cash', mobile: '', address: '', damageType: '', remarks: '',
  transport: '', others: '', discountPct: '', discountAmt: '', cash: '', cashAuto: false, entry: 'Demo',
});

const invoiceSection = (extra: Section['fields'] = []): Section => ({ cols: 4, fields: [{ key: 'invoice', label: 'Invoice Number', kind: 'readonly', required: true }, { key: 'date', label: 'Date', kind: 'date', required: true }, ...extra] });
const remarks: Section[] = [{ cols: 1, fields: [{ key: 'remarks', label: 'Remarks', kind: 'textarea', placeholder: 'Add remarks for this return' }] }];

export function TransferEntryPage() {
  const columns: LineColumn[] = [
    { key: 'itemCode', label: 'Item ID' },
    { key: 'name', label: 'Item Name' },
    { key: 'unit', label: 'Unit' },
    { key: 'qty', label: 'Qty', numeric: true },
    { key: 'price', label: 'Transfer Price', numeric: true },
    { key: 'amount', label: 'Total Amount', numeric: true },
  ];
  return (
    <LinesForm<LineDoc>
      title="Transfer Entry"
      description="Transfer products one branch to another."
      collection={transfers}
      refPrefix="TR"
      noun="Transfer"
      listPath="/others/transfer-list"
      totals="full"
      priceKey="price"
      blank={blankDoc}
      warning="DON'T REFRESH the page while adding items — refreshing will lose unsaved item entries."
      header={[invoiceSection([{ key: 'fromBranch', label: 'From Branch', required: true }, { key: 'toBranch', label: 'To Branch', required: true }])]}
      entry={(add) => <LineEntry add={add} price={{ label: 'Transfer Price', from: 'purchasePrice' }} />}
      columns={columns}
      footer={remarks}
    />
  );
}

export function QuotationEntryPage() {
  return (
    <LinesForm<LineDoc>
      title="Quotation Entry"
      description="Create draft sales quotations for customers."
      collection={quotations}
      refPrefix="Q"
      noun="Quotation"
      submitLabel="Submit Quotation"
      listPath="/others/quotation-list"
      totals="count"
      priceKey="price"
      blank={blankDoc}
      header={[{ cols: 2, fields: [{ key: 'invoice', label: 'Invoice Number', kind: 'readonly' }, { key: 'date', label: 'Date', kind: 'date', required: true }] }]}
      partySlot={(d, set) => <CustomerSlot draft={d} set={set} />}
      entry={(add) => <LineEntry add={add} price={{ label: 'Sales Price', from: 'salesPrice' }} note />}
      columns={[
        { key: 'itemCode', label: 'Item ID' },
        { key: 'name', label: 'Item Name' },
        { key: 'qty', label: 'Qty', numeric: true },
        { key: 'price', label: 'Sales Price', numeric: true },
        { key: 'amount', label: 'Total Amount', numeric: true },
        { key: 'note', label: 'Note' },
      ]}
      footer={[{ cols: 1, fields: [{ key: 'remarks', label: 'Remarks' }] }]}
    />
  );
}

export function ChalanEntryPage() {
  return (
    <LinesForm<LineDoc>
      title="Challan Entry"
      description="Record and manage product chalans for delivery or receipt tracking."
      collection={chalans}
      refPrefix="CH"
      noun="Challan"
      submitLabel="Submit Challan"
      listPath="/others/chalan-list"
      totals="count"
      blank={blankDoc}
      header={[{ cols: 2, fields: [{ key: 'invoice', label: 'Invoice Number', kind: 'readonly' }, { key: 'date', label: 'Date', kind: 'date', required: true }] }]}
      partySlot={(d, set) => <CustomerSlot draft={d} set={set} />}
      entry={(add) => <LineEntry add={add} note />}
      columns={[
        { key: 'itemCode', label: 'Item ID' },
        { key: 'name', label: 'Item Name' },
        { key: 'qty', label: 'Qty', numeric: true },
        { key: 'note', label: 'Note' },
      ]}
      footer={[{ cols: 1, fields: [{ key: 'remarks', label: 'Remarks' }] }]}
    />
  );
}

export function DamageEntryPage() {
  return (
    <LinesForm<LineDoc>
      title="Damage Entry"
      description="Record damaged items to update your inventory accurately."
      collection={damages}
      refPrefix="DM"
      noun="Damage"
      submitLabel="Submit Damage"
      listPath="/others/damage-list"
      totals="full"
      priceKey="price"
      qtyKey="damageQty"
      blank={blankDoc}
      header={[{ cols: 2, fields: [{ key: 'invoice', label: 'Invoice Number', kind: 'readonly' }, { key: 'date', label: 'Date', kind: 'date', required: true }] }]}
      partySlot={(d, set) => <CustomerSlot draft={d} set={set} />}
      entry={(add) => <LineEntry add={add} price={{ label: 'Purchase Price', from: 'purchasePrice' }} damageQty />}
      columns={[
        { key: 'itemCode', label: 'Item ID' },
        { key: 'name', label: 'Item Name' },
        { key: 'unit', label: 'Unit' },
        { key: 'qty', label: 'Qty', numeric: true },
        { key: 'damageQty', label: 'Damage Qty', numeric: true },
        { key: 'price', label: 'Purchase Price', numeric: true },
        { key: 'amount', label: 'Total Amount', numeric: true },
      ]}
      footer={[
        { cols: 1, fields: [{ key: 'damageType', label: 'Select Damage Type', kind: 'select', options: ['Broken', 'Expired', 'Water Damage', 'Lost', 'Other'] }] },
        ...remarks,
      ]}
    />
  );
}

interface DocListProps {
  title: string;
  description: string;
  addLabel: string;
  addPath: string;
  collection: Collection<LineDoc>;
  kind: 'transfer' | 'quotation' | 'chalan' | 'damage';
}

function DocList({ title, description, addLabel, addPath, collection, kind }: DocListProps) {
  const party = { header: kind === 'quotation' ? 'Supplier Name' : kind === 'chalan' ? 'Customer Name' : 'Supplier Name' };
  const money = (n: number) => formatFixed(n);
  return (
    <RecordList<LineDoc>
      title={title}
      description={description}
      collection={collection}
      addLabel={addLabel}
      addPath={addPath}
      dateOf={(d) => d.date}
      submitLabel={kind === 'quotation' ? 'Filter by Date' : 'Search'}
      textOf={(d) => `${d.invoice} ${d.clientName} ${d.fromBranch} ${d.toBranch}`}
      printRow={(d) => printLines(d.invoice, [['Date', d.date], [kind === 'transfer' ? 'From' : 'Customer', kind === 'transfer' ? d.fromBranch : d.clientName], ['Items', d.itemCount], ['Total', money(d.total)]])}
      columns={
        kind === 'transfer'
          ? [
              { header: 'From Branch', cell: (d) => d.fromBranch, text: (d) => d.fromBranch },
              { header: 'To Branch', cell: (d) => d.toBranch },
              { header: 'Invoice', cell: (d) => mutedCell(d.invoice) },
              { header: 'Date', cell: (d) => dateCell(d.date) },
              { header: 'Total', numeric: true, cell: (d) => money(d.total) },
              { header: 'Discont', numeric: true, cell: (d) => money(Number(d.discountAmt) || 0) },
              { header: 'Cash', numeric: true, cell: (d) => money(Number(d.cash) || 0) },
              { header: 'Due', numeric: true, cell: (d) => money(d.due) },
              { header: 'Entry', cell: (d) => mutedCell(d.entry) },
            ]
          : kind === 'damage'
            ? [
                { header: party.header, cell: (d) => d.clientName, text: (d) => d.clientName },
                { header: 'Invoice No', cell: (d) => mutedCell(d.invoice) },
                { header: 'Date', cell: (d) => dateCell(d.date) },
                { header: 'Item Total', numeric: true, cell: (d) => d.itemCount },
                { header: 'Qty Total', numeric: true, cell: (d) => d.totalQty },
                { header: 'Amount', numeric: true, cell: (d) => money(d.total) },
                { header: 'Entry', cell: (d) => mutedCell(d.entry) },
              ]
            : kind === 'chalan'
              ? [
                  { header: 'Customer Name', cell: (d) => d.clientName, text: (d) => d.clientName },
                  { header: 'Invoice No', cell: (d) => mutedCell(d.invoice) },
                  { header: 'Date', cell: (d) => dateCell(d.date) },
                  { header: 'Customer ID', cell: (d) => mutedCell(d.clientCode) },
                  { header: 'Remarks', cell: (d) => mutedCell(d.remarks) },
                  { header: 'Entry', cell: (d) => mutedCell(d.entry) },
                ]
              : [
                  { header: 'Supplier Name', cell: (d) => d.clientName, text: (d) => d.clientName },
                  { header: 'Invoice No', cell: (d) => mutedCell(d.invoice) },
                  { header: 'Date', cell: (d) => dateCell(d.date) },
                  { header: 'Supplier ID', cell: (d) => mutedCell(d.clientCode) },
                  { header: 'Total', numeric: true, cell: (d) => money(d.total) },
                  { header: 'Entry', cell: (d) => mutedCell(d.entry) },
                ]
      }
    />
  );
}

export const TransferListPage = () => <DocList kind="transfer" title="Transfer List" description="Manage all your Transfer entries and transactions here." addLabel="New Transfer" addPath="/others/transfer-entry" collection={transfers} />;
export const QuotationListPage = () => <DocList kind="quotation" title="Quotation List" description="View and manage all your quotations in one place." addLabel="Add Quotation" addPath="/others/quotation-entry" collection={quotations} />;
export const ChalanListPage = () => <DocList kind="chalan" title="Challan Invoice List" description="Track and manage all challan invoices related to product movement." addLabel="Add Challan" addPath="/others/chalan-entry" collection={chalans} />;
export const DamageListPage = () => <DocList kind="damage" title="Damaged Invoice List" description="Track and manage all damaged product invoices in your inventory." addLabel="Add Damage" addPath="/others/damage-entry" collection={damages} />;
