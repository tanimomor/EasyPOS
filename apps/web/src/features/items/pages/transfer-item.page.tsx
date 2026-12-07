import { CalendarDays, List, Printer, Send } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { messageOf } from '@/shared/api/http';
import { formatFixed, isoDate } from '@/shared/lib/format';
import { esc, POPUP_BLOCKED, printDocument } from '@/shared/lib/print';
import { Button } from '@/shared/ui/button';
import { CollapseSection } from '@/shared/ui/collapse-section';
import { Field, NumberInput, TextInput } from '@/shared/ui/field';
import { PageHeader } from '@/shared/ui/page-header';
import { notInDesign, toast, toastError } from '@/shared/ui/toast';
import { ItemPicker } from '../components/item-picker';
import { transfersApi } from '../items-api';
import type { Item } from '../types';
import { useAuth } from '@/features/auth/auth-store';

const num = (v: string) => (v === '' ? 0 : Number(v));

interface Side {
  item: Item | null;
  qty: number;
  price: number;
}
const empty: Side = { item: null, qty: 0, price: 0 };

interface Saved {
  invoiceNo: string;
  date: string;
  remarks: string;
  from: Side;
  to: Side;
}

function Panel({ title, qtyLabel, priceLabel, branchLabel, branch, side, onChange }: { title: string; qtyLabel: string; priceLabel: string; branchLabel: string; branch: string; side: Side; onChange: (s: Side) => void }) {
  return (
    <div className="card card--accent transfer__panel">
      <div className="card__body stack">
        <h3 className="transfer__title">{title}</h3>
        <ItemPicker scanLabel="Scan Barcode" searchLabel="Search By Item Name" onSelect={(item) => onChange({ item, qty: side.qty, price: item.purchasePrice })} />
        <div className="grid grid--2">
          <Field label="Item Code" required>{(id) => <TextInput id={id} readOnly value={side.item?.code ?? ''} />}</Field>
          <Field label="Item Name" required>{(id) => <TextInput id={id} readOnly value={side.item?.name ?? ''} />}</Field>
          <Field label={qtyLabel} required>
            {(id) => <NumberInput id={id} min={0} step="1" value={side.qty || ''} onChange={(e) => onChange({ ...side, qty: Math.floor(num(e.target.value)) })} />}
          </Field>
          <Field label={priceLabel} required>
            {(id) => <NumberInput id={id} min={0} step="0.01" value={side.price || ''} onChange={(e) => onChange({ ...side, price: num(e.target.value) })} />}
          </Field>
          <Field label="Price With Transport">{(id) => <TextInput id={id} disabled value={side.price ? formatFixed(side.price) : ''} />}</Field>
          <Field label="Total Amount" required>{(id) => <TextInput id={id} readOnly value={formatFixed(side.qty * side.price)} />}</Field>
          <Field label={`${branchLabel} Branch ID`}>{(id) => <TextInput id={id} readOnly value="1" />}</Field>
          <Field label={`${branchLabel} Branch Name`}>{(id) => <TextInput id={id} readOnly value={branch} />}</Field>
        </div>
        <Field label="Stock">{(id) => <TextInput id={id} disabled value={side.item ? String(side.item.stock) : ''} />}</Field>
      </div>
    </div>
  );
}

export function TransferItemPage() {
  const branch = useAuth((s) => s.tenant?.name ?? '');
  const [from, setFrom] = useState<Side>(empty);
  const [to, setTo] = useState<Side>(empty);
  const [remarks, setRemarks] = useState('');
  const [invoice, setInvoice] = useState('');
  const [last, setLast] = useState<Saved | null>(null);
  const [busy, setBusy] = useState(false);

  const loadInvoice = useCallback(() => {
    transfersApi.nextInvoice().then(setInvoice).catch((err) => toastError(messageOf(err)));
  }, []);
  useEffect(loadInvoice, [loadInvoice]);

  const submit = async () => {
    if (busy) return;
    if (!from.item) return toastError('Choose the item to transfer from.');
    if (!to.item) return toastError('Choose the item to transfer to.');
    setBusy(true);
    try {
      const t = await transfersApi.create({ remarks, from: { itemId: from.item.id, qty: from.qty, price: from.price }, to: { itemId: to.item.id, qty: to.qty, price: to.price } });
      setLast({ invoiceNo: t.invoiceNo, date: t.date, remarks, from, to });
      toast(`Transfer ${t.invoiceNo} saved.`);
      setFrom(empty);
      setTo(empty);
      setRemarks('');
      loadInvoice();
    } catch (err) {
      toastError(messageOf(err));
    } finally {
      setBusy(false);
    }
  };

  const print = () => {
    if (!last) return toastError('Submit a transfer first, then print it.');
    const body = `<h3>Item Transfer ${esc(last.invoiceNo)}</h3><p>${esc(last.date)}</p><p>Out: ${esc(last.from.item?.name ?? '')} × ${last.from.qty}</p><p>In: ${esc(last.to.item?.name ?? '')} × ${last.to.qty}</p><p>${esc(last.remarks)}</p>`;
    if (!printDocument(last.invoiceNo, body)) toastError(POPUP_BLOCKED);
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
            <Panel title="Item Transfer From (Out Qty)" qtyLabel="Transfer Qty" priceLabel="Transfer Price" branchLabel="Transfer" branch={branch} side={from} onChange={setFrom} />
            <Panel title="Item Transfer To (In Qty)" qtyLabel="Receive Qty" priceLabel="Receive Price" branchLabel="Receive" branch={branch} side={to} onChange={setTo} />
          </div>
        </CollapseSection>
        <div className="card action-bar">
          <div className="row">
            <Button variant="success" disabled={busy} icon={<Send size={16} />} onClick={() => void submit()}>Submit Transfer</Button>
            <Button variant="dark" icon={<Printer size={16} />} onClick={print}>Print</Button>
            <Button variant="brand-outline" icon={<List size={16} />} onClick={() => notInDesign('View Transfer')}>View Transfer</Button>
          </div>
        </div>
      </div>
    </>
  );
}
