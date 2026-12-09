import { CirclePlus, Scissors } from 'lucide-react';
import { useEffect, useImperativeHandle, useState, type ReactNode, type Ref } from 'react';
import { ItemPicker, nameOf, useGroups, type Item } from '@/features/items';
import { Button } from '@/shared/ui/button';
import { Field, NumberInput, TextInput } from '@/shared/ui/field';
import { toastError } from '@/shared/ui/toast';
import { lineAmount, lineBilling } from '../calc';
import type { DocKind, Line } from '../types';
import type { Entry } from '../use-entry';
import { useRowEdit } from '../use-row-edit';

export type EntryField = 'stock' | 'qty' | 'damage' | 'price' | 'amount' | 'billingPrice' | 'billingAmount' | 'rs' | 'ws' | 'discountItems' | 'code' | 'disc' | 'note';

interface Props {
  kind: DocKind;
  fields: EntryField[];
  priceFrom: 'purchase' | 'sales' | 'wholesale';
  priceLabel: string;
  /** The invoice being entered: rows are added to it, and its chosen row is changed here. */
  entry: Pick<Entry, 'lines' | 'selected' | 'setSelected' | 'add' | 'cut'>;
  /** Buttons after Add and Cut, like "Return". */
  extraButtons?: ReactNode;
  /** A return: the row is added with a negative qty, so it takes from the total. */
  returnMode?: boolean;
  /** Lets the screen choose an item itself (for "Search IMEI"). */
  apiRef?: Ref<EntryApi>;
}

export interface EntryApi {
  choose: (item: Item, how: 'scan' | 'search') => void;
}

const num = (v: string) => (v === '' ? 0 : Number(v));
const unitPrice = (item: Item, from: Props['priceFrom']) => (from === 'purchase' ? item.purchasePrice : from === 'wholesale' ? item.wholesalePrice : item.salesPrice);
let lineKey = 1;

/** The strip above every invoice list: find an item, fill its numbers, press Add (or Cut to take the chosen row out). */
export function LineEntryForm({ kind, fields, priceFrom, priceLabel, entry, extraButtons, returnMode, apiRef }: Props) {
  const { units, categories } = useGroups();
  const [item, setItem] = useState<Item | null>(null);
  const [qty, setQty] = useState(0);
  const [damage, setDamage] = useState(0);
  const [price, setPrice] = useState(0);
  const [billing, setBilling] = useState(0);
  const [rs, setRs] = useState(0);
  const [ws, setWs] = useState(0);
  const [disc, setDisc] = useState(0);
  const [note, setNote] = useState('');

  const clear = () => {
    setItem(null);
    setQty(0);
    setDamage(0);
    setPrice(0);
    setBilling(0);
    setRs(0);
    setWs(0);
    setDisc(0);
    setNote('');
  };

  const { editing, stop } = useRowEdit(
    entry,
    (line, i) => {
      setItem(i);
      setQty(Math.abs(line.qty));
      setDamage(line.damageQty);
      setPrice(line.price);
      setBilling(line.billingPrice);
      setRs(line.rsPrice);
      setWs(line.wsPrice);
      setDisc(line.discount);
      setNote(line.note);
    },
    clear,
  );

  const choose = (i: Item, how: 'scan' | 'search') => {
    stop();
    setItem(i);
    const p = unitPrice(i, priceFrom);
    setPrice(p);
    setBilling(p);
    setRs(i.salesPrice);
    setWs(i.wholesalePrice);
    setQty(how === 'scan' ? 1 : 0);
    setDamage(0);
    setDisc(0);
    setNote('');
  };

  useImperativeHandle(apiRef, () => ({ choose }));

  // The Retail / Wholesale switch changes the price of the item that is already chosen.
  useEffect(() => {
    if (item) setPrice(unitPrice(item, priceFrom));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [priceFrom]);

  const amount = lineAmount(kind, { qty, damageQty: damage, price, discount: disc });
  const billingAmount = lineBilling({ qty, billingPrice: billing });

  const add = () => {
    if (!item) return toastError('Choose an item first: scan it or search it.');
    const hasDamage = fields.includes('damage');
    if (!(qty > 0 || (hasDamage && damage > 0))) return toastError('Qty must be more than zero.');
    if (price < 0 || disc < 0 || disc > price) return toastError('Check the price and the discount.');
    // A row that was a return stays one.
    const back = returnMode || (editing !== undefined && editing.qty < 0);
    entry.add({
      key: editing?.key ?? `l${lineKey++}`,
      itemId: item.id,
      code: item.code,
      name: item.name,
      unit: nameOf(units, item.unitId),
      category: nameOf(categories, item.categoryId),
      qty: back ? -Math.abs(qty) : qty,
      damageQty: damage,
      price,
      discount: disc,
      billingPrice: billing,
      rsPrice: rs,
      wsPrice: ws,
      note,
    });
    clear();
  };

  const money = (label: string, value: number, set?: (n: number) => void, opts: { disabled?: boolean } = {}) => (
    <Field label={label} key={label}>
      {(id) => (
        <NumberInput
          id={id}
          min={0}
          step="0.01"
          placeholder="0"
          disabled={opts.disabled}
          readOnly={!set}
          value={value || ''}
          onChange={set ? (e) => set(num(e.target.value)) : undefined}
        />
      )}
    </Field>
  );

  const render: Record<EntryField, () => ReactNode> = {
    stock: () => null,
    qty: () => money('Qty', qty, setQty),
    damage: () => money('Damage Qty', damage, setDamage),
    price: () => money(priceLabel, price, setPrice),
    amount: () => money('Amount', amount),
    billingPrice: () => money('Billing Price', billing, setBilling),
    billingAmount: () => money('Billing Amount', billingAmount, undefined, { disabled: true }),
    rs: () => money('R.S Price', rs, setRs),
    ws: () => money('W.S Price', ws, setWs),
    discountItems: () => money('Discount (Items Settings)', 0, undefined, { disabled: true }),
    code: () => (
      <Field label="Code" key="code">
        {(id) => <TextInput id={id} readOnly disabled value={item?.code ?? ''} />}
      </Field>
    ),
    disc: () => money('Disc.', disc, setDisc),
    note: () => (
      <Field label="Item Note" key="note">
        {(id) => <TextInput id={id} value={note} onChange={(e) => setNote(e.target.value)} />}
      </Field>
    ),
  };

  return (
    <section className="card">
      <div className="card__body stack">
        <ItemPicker
          onSelect={choose}
          chosen={item?.name}
          onUnchoose={() => {
            stop();
            setItem(null);
          }}
          searchAside={
            <a className="btn btn--brand-outline btn--sm" href="/inventory/item/add-item" target="_blank" rel="noreferrer">
              + Add New
            </a>
          }
          extra={<Field label="Stock">{(id) => <TextInput id={id} readOnly disabled value={item ? String(item.stock) : '0'} />}</Field>}
        />
        <div className="grid grid--4 trade__fields">
          {item && !fields.includes('code') && <Field label="Item Code">{(id) => <TextInput id={id} readOnly value={item.code} />}</Field>}
          {item && <Field label="Item Name">{(id) => <TextInput id={id} readOnly value={item.name} />}</Field>}
          {fields.filter((f) => f !== 'stock').map((f) => render[f]())}
        </div>
        <div className="row">
          <Button variant="brand-outline" icon={<CirclePlus size={16} />} onClick={add}>
            {editing ? 'Update' : 'Add'}
          </Button>
          <Button variant="dark" icon={<Scissors size={16} />} onClick={entry.cut}>
            Cut
          </Button>
          {extraButtons}
        </div>
      </div>
    </section>
  );
}

