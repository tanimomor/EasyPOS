import { Printer, Send, List, CalendarDays } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/shared/ui/button';
import { CollapseSection } from '@/shared/ui/collapse-section';
import { Field, NumberInput, TextInput } from '@/shared/ui/field';
import { PageHeader } from '@/shared/ui/page-header';
import { notInDesign, toast, toastError } from '@/shared/ui/toast';
import { formatFixed, isoDate } from '@/shared/lib/format';
import { ItemPicker } from '../components/item-picker';
import { makeRef, useItemsStore } from '../items-store';
import type { Item, Transfer } from '../types';

const BRANCH = { id: '1', name: 'Main store' };
const num = (v: string) => (v === '' ? 0 : Number(v));

interface Side {
  item: Item | null;
  qty: number;
  price: number;
}
const empty: Side = { item: null, qty: 0, price: 0 };

function Panel({ title, qtyLabel, priceLabel, branchLabel, side, onChange }: { title: string; qtyLabel: string; priceLabel: string; branchLabel: string; side: Side; onChange: (s: Side) => void }) {
  return (
    <div className="card card--accent transfer__panel">
      <div className="card__body stack">
        <h3 className="transfer__title">{title}</h3>
        <ItemPicker
          scanLabel="Scan Barcode"
          searchLabel="Search By Item Name"
          onSelect={(item) => onChange({ item, qty: side.qty, price: item.purchasePrice })}
        />
        <div className="grid grid--2">
          <Field label="Item Code" required>{(id) => <TextInput id={id} readOnly value={side.item?.code ?? ''} />}</Field>
          <Field label="Item Name" required>{(id) => <TextInput id={id} readOnly value={side.item?.name ?? ''} />}</Field>
          <Field label={qtyLabel} required>
            {(id) => <NumberInput id={id} min={0} value={side.qty || ''} onChange={(e) => onChange({ ...side, qty: num(e.target.value) })} />}
          </Field>
          <Field label={priceLabel} required>
            {(id) => <NumberInput id={id} min={0} step="0.01" value={side.price || ''} onChange={(e) => onChange({ ...side, price: num(e.target.value) })} />}
          </Field>
          <Field label="Price With Transport">{(id) => <TextInput id={id} disabled value={side.price ? formatFixed(side.price) : ''} />}</Field>
          <Field label="Total Amount" required>{(id) => <TextInput id={id} readOnly value={formatFixed(side.qty * side.price)} />}</Field>
          <Field label={`${branchLabel} Branch ID`}>{(id) => <TextInput id={id} readOnly value={BRANCH.id} />}</Field>
          <Field label={`${branchLabel} Branch Name`}>{(id) => <TextInput id={id} readOnly value={BRANCH.name} />}</Field>
        </div>
        <Field label="Stock">{(id) => <TextInput id={id} disabled value={side.item ? String(side.item.stock) : ''} />}</Field>
      </div>
    </div>
  );
}

export function TransferItemPage() {
  const { transfers, addTransfer, items } = useItemsStore();
  const [from, setFrom] = useState<Side>(empty);
  const [to, setTo] = useState<Side>(empty);
  const [remarks, setRemarks] = useState('');
  const [last, setLast] = useState<Transfer | null>(null);
  const invoice = makeRef('T', transfers.length + 17);

  const submit = () => {
    const result = addTransfer({
      remarks,
      fromItemId: from.item?.id ?? '',
      toItemId: to.item?.id ?? '',
      outQty: from.qty,
      outPrice: from.price,
      inQty: to.qty,
      inPrice: to.price,
    });
    if (!result.ok) return toastError(result.error);
    setLast(result.value);
    toast(`Transfer ${result.value.invoiceNo} saved.`);
    setFrom(empty);
    setTo(empty);
    setRemarks('');
  };

  const print = () => {
    if (!last) return toastError('Submit a transfer first, then print it.');
    const from = items.find((i) => i.id === last.fromItemId);
    const to = items.find((i) => i.id === last.toItemId);
    const w = window.open('', '_blank', 'width=480,height=600');
    if (!w) return toastError('The browser blocked the print window. Allow pop-ups for this page.');
    const esc = (t: string) => t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
    w.document.write(`<title>${esc(last.invoiceNo)}</title><body style="font-family:sans-serif"><h3>Item Transfer ${esc(last.invoiceNo)}</h3><p>${esc(last.date)}</p><p>Out: ${esc(from?.name ?? '')} × ${last.outQty}</p><p>In: ${esc(to?.name ?? '')} × ${last.inQty}</p><p>${esc(last.remarks)}</p></body>`);
    w.document.close();
    w.print();
  };

  return (
    <>
      <PageHeader title="Item Transfer" description="Individual Item Transfer" />
      <div className="stack">
        <CollapseSection title="Invoice Information">
          <div className="grid grid--3">
            <Field label="Invoice Number" required>{(id) => <TextInput id={id} readOnly value={invoice} />}</Field>
            <Field label="Date" required>
              {(id) => (
                <div className="input-icon">
                  <TextInput id={id} readOnly value={isoDate()} />
                  <CalendarDays size={16} aria-hidden="true" />
                </div>
              )}
            </Field>
            <Field label="Remarks">{(id) => <TextInput id={id} value={remarks} onChange={(e) => setRemarks(e.target.value)} />}</Field>
          </div>
        </CollapseSection>
        <CollapseSection title="Transfer Information">
          <div className="grid grid--2">
            <Panel title="Item Transfer From (Out Qty)" qtyLabel="Transfer Qty" priceLabel="Transfer Price" branchLabel="Transfer" side={from} onChange={setFrom} />
            <Panel title="Item Transfer To (In Qty)" qtyLabel="Receive Qty" priceLabel="Receive Price" branchLabel="Receive" side={to} onChange={setTo} />
          </div>
        </CollapseSection>
        <div className="card action-bar">
          <div className="row">
            <Button variant="success" icon={<Send size={16} />} onClick={submit}>Submit Transfer</Button>
            <Button variant="dark" icon={<Printer size={16} />} onClick={print}>Print</Button>
            <Button variant="brand-outline" icon={<List size={16} />} onClick={() => notInDesign('View Transfer')}>View Transfer</Button>
          </div>
        </div>
      </div>
    </>
  );
}
