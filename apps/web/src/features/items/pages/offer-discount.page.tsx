import { Check as TickIcon, Percent, Send } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { Field, NumberInput, TextInput } from '@/shared/ui/field';
import { PageHeader } from '@/shared/ui/page-header';
import { toast, toastError } from '@/shared/ui/toast';
import { cx } from '@/shared/lib/cx';
import { formatFixed, isoDate } from '@/shared/lib/format';
import { ItemPicker } from '../components/item-picker';
import { messageOf } from '@/shared/api/http';
import { nameOf, useGroups } from '../groups-store';
import { discountsApi } from '../items-api';
import type { Item } from '../types';

const num = (v: string) => (v === '' ? 0 : Number(v));

export function OfferDiscountPage() {
  const { companies, categories } = useGroups();
  const [from, setFrom] = useState(isoDate());
  const [to, setTo] = useState(isoDate());
  const [type, setType] = useState<'item' | 'value'>('item');
  const [item, setItem] = useState<Item | null>(null);
  const [percent, setPercent] = useState(0);
  const [ref, setRef] = useState('');
  const [busy, setBusy] = useState(false);
  // Shown for the person; the server works the real amount out again from the retail price.
  const amount = item ? Math.round(item.salesPrice * percent) / 100 : 0;

  const loadRef = () => {
    discountsApi.nextRef().then(setRef).catch((err) => toastError(messageOf(err)));
  };
  useEffect(loadRef, []);

  const submit = async () => {
    if (type === 'value') return toastError('Value Wise offers are not in the design yet.');
    if (!item) return toastError('Choose the item this discount is for.');
    if (busy) return;
    setBusy(true);
    try {
      const offer = await discountsApi.create({ fromDate: from, toDate: to, itemId: item.id, percent });
      toast(`Discount ${offer.refNo} saved.`);
      setItem(null);
      setPercent(0);
      loadRef();
    } catch (err) {
      toastError(messageOf(err));
    } finally {
      setBusy(false);
    }
  };

  const types = [
    { value: 'item', title: 'Item Wise', text: 'Apply a discount to a specific product.' },
    { value: 'value', title: 'Value Wise', text: 'Apply a discount when the order value is in a range.' },
  ] as const;

  return (
    <>
      <PageHeader
        title="Offer & Discount Settings"
        description="Create and manage discount offers for items and orders."
        guide
        actions={<span className="badge badge--green">Active offer engine</span>}
      />
      <div className="stack">
        <Card title="Offer Details">
          <div className="stack">
            <div className="grid grid--3">
              <Field label="Discount Ref. No" required>{(id) => <TextInput id={id} readOnly value={ref} />}</Field>
              <Field label="From Date">{(id) => <TextInput id={id} type="date" value={from} onChange={(e) => setFrom(e.target.value)} />}</Field>
              <Field label="To Date">{(id) => <TextInput id={id} type="date" value={to} onChange={(e) => setTo(e.target.value)} />}</Field>
            </div>
            <fieldset className="offer__types">
              <legend className="field__label">
                Offer Type <span className="field__req">*</span>
              </legend>
              <div className="grid grid--2">
                {types.map((t) => (
                  <button key={t.value} type="button" className={cx('offer__type', type === t.value && 'is-selected')} aria-pressed={type === t.value} onClick={() => setType(t.value)}>
                    <span className="offer__tick" aria-hidden="true">{type === t.value && <TickIcon size={14} />}</span>
                    <span>
                      <b>{t.title}</b>
                      <br />
                      <span className="muted">{t.text}</span>
                    </span>
                  </button>
                ))}
              </div>
            </fieldset>
          </div>
        </Card>

        {type === 'item' ? (
          <Card title="Item Wise Discount">
            <div className="stack">
              <p className="muted">Scan or search the item, then set its discount.</p>
              <ItemPicker onSelect={(i) => { setItem(i); setPercent(0); }} />
              <div className="offer__selected">
                <p className="gen__section"><b>SELECTED ITEM</b></p>
                <div className="grid grid--4">
                  <Field label="Item Code">{(id) => <TextInput id={id} readOnly value={item?.code ?? ''} />}</Field>
                  <Field label="Item Name">{(id) => <TextInput id={id} readOnly value={item?.name ?? ''} />}</Field>
                  <Field label="Company">{(id) => <TextInput id={id} readOnly value={item ? nameOf(companies, item.companyId) : ''} />}</Field>
                  <Field label="Category">{(id) => <TextInput id={id} readOnly value={item ? nameOf(categories, item.categoryId) : ''} />}</Field>
                  <Field label="Retail Price">{(id) => <TextInput id={id} readOnly value={item ? formatFixed(item.salesPrice) : ''} />}</Field>
                  <Field label="Wholesale Price">{(id) => <TextInput id={id} readOnly value={item ? formatFixed(item.wholesalePrice) : ''} />}</Field>
                  <Field label="Discount (%)">
                    {(id) => (
                      <div className="input-icon">
                        <NumberInput id={id} min={0} max={100} step="0.01" value={percent || ''} onChange={(e) => setPercent(Math.min(100, num(e.target.value)))} disabled={!item} />
                        <Percent size={16} aria-hidden="true" />
                      </div>
                    )}
                  </Field>
                  <Field label="Discount Amount">{(id) => <TextInput id={id} readOnly value={item ? formatFixed(amount) : ''} />}</Field>
                </div>
              </div>
            </div>
          </Card>
        ) : (
          <Card title="Value Wise Discount">
            <div className="placeholder">The Value Wise form is not in the design pictures, so it is not built yet.</div>
          </Card>
        )}

        <div className="card action-bar">
          <span className="muted">Ready</span>
          <Button variant="success" disabled={busy} icon={<Send size={16} />} onClick={() => void submit()}>Submit Discount</Button>
        </div>
      </div>
    </>
  );
}
