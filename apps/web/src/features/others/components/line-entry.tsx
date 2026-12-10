import { useState } from 'react';
import { ClientPicker, type Client } from '@/features/clients';
import { ItemPicker, type Item } from '@/features/items';
import { Field, NumberInput, TextInput } from '@/shared/ui/field';
import { AddCut, type Line } from '@/shared/ui/lines-form';
import type { Draft, Value } from '@/shared/ui/record-form';
import { toastError } from '@/shared/ui/toast';

interface LineEntryProps {
  add: (line: Line) => void;
  /** The price box: its label and which price of the item fills it. Empty: this document has no prices. */
  price?: { label: string; from: 'purchasePrice' | 'salesPrice' };
  note?: boolean;
  /** A damage has "Qty" and "Damage Qty". */
  damageQty?: boolean;
}

/** The strip under "Invoice Details": scan or search an item, its quantity and price, then Add. */
export function LineEntry({ add, price, note, damageQty }: LineEntryProps) {
  const [item, setItem] = useState<Item | null>(null);
  const [qty, setQty] = useState<number | ''>('');
  const [dmg, setDmg] = useState<number | ''>('');
  const [unit, setUnit] = useState<number | ''>('');
  const [text, setText] = useState('');
  const clear = () => {
    setItem(null);
    setQty('');
    setDmg('');
    setUnit('');
    setText('');
  };
  const choose = (i: Item) => {
    setItem(i);
    if (price) setUnit(i[price.from]);
  };
  const submit = () => {
    if (!item) return toastError('Choose an item first.');
    if (!(Number(qty) > 0)) return toastError('Qty must be more than zero.');
    if (damageQty && !(Number(dmg) > 0)) return toastError('Damage Qty must be more than zero.');
    const rate = Number(unit) || 0;
    add({ itemId: item.id, itemCode: item.code, name: item.name, unit: '', qty: Number(qty), ...(damageQty ? { damageQty: Number(dmg) } : {}), ...(price ? { price: rate, amount: (damageQty ? Number(dmg) : Number(qty)) * rate } : {}), ...(note ? { note: text } : {}) });
    clear();
  };
  return (
    <div className="stack">
      <ItemPicker onSelect={(i) => choose(i)} chosen={item?.name} onUnchoose={() => setItem(null)} />
      <div className="grid grid--4">
        <Field label="Qty">{(id) => <NumberInput id={id} min={0} value={qty} onChange={(e) => setQty(e.target.value === '' ? '' : Number(e.target.value))} />}</Field>
        {damageQty && <Field label="Damage Qty">{(id) => <NumberInput id={id} min={0} value={dmg} onChange={(e) => setDmg(e.target.value === '' ? '' : Number(e.target.value))} />}</Field>}
        {price && <Field label={price.label}>{(id) => <NumberInput id={id} min={0} value={unit} onChange={(e) => setUnit(e.target.value === '' ? '' : Number(e.target.value))} />}</Field>}
        {price && <Field label="Amount">{(id) => <input id={id} className="input" readOnly value={((damageQty ? Number(dmg) : Number(qty)) || 0) * (Number(unit) || 0)} />}</Field>}
        {note && <Field label="Note">{(id) => <TextInput id={id} value={text} onChange={(e) => setText(e.target.value)} />}</Field>}
      </div>
      <AddCut onAdd={submit} onCut={clear} />
    </div>
  );
}

/** "Search Customer" with its Client ID, name, mobile and address; a walk-in stays "Cash". */
export function CustomerSlot({ draft, set }: { draft: Draft; set: (key: string, v: Value) => void }) {
  const [client, setClient] = useState<Client | null>(null);
  return (
    <div className="stack">
      <ClientPicker
        kind="customer"
        label="Search Customer"
        emptyText="Cash"
        value={client}
        onChange={(c) => {
          setClient(c);
          set('clientCode', c?.code ?? '');
          set('clientName', c?.name ?? 'Cash');
          set('mobile', c?.mobile ?? '');
          set('address', c?.address ?? '');
        }}
      />
      <div className="grid grid--4">
        <Field label="Client ID" required>{(id) => <input id={id} className="input" readOnly value={String(draft.clientCode ?? '')} />}</Field>
        <Field label="Client Name" required>{(id) => <input id={id} className="input" readOnly value={String(draft.clientName ?? '')} />}</Field>
        <Field label="Mobile">{(id) => <input id={id} className="input" readOnly value={String(draft.mobile ?? '')} />}</Field>
        <Field label="Address">{(id) => <input id={id} className="input" readOnly value={String(draft.address ?? '')} />}</Field>
      </div>
    </div>
  );
}
