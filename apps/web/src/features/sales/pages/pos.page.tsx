import { List, Plus, Printer, RotateCcw, Scissors, CirclePlus, ChevronDown, Pause } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { clientsApi, type Client } from '@/features/clients';
import { ItemPicker, nameOf, useGroups, type Item } from '@/features/items';
import { messageOf } from '@/shared/api/http';
import { Button } from '@/shared/ui/button';
import { Check, Field, NumberInput, Select, Switch, TextInput } from '@/shared/ui/field';
import { PageHeader } from '@/shared/ui/page-header';
import { formatFixed } from '@/shared/lib/format';
import { notInDesign, toast, toastError } from '@/shared/ui/toast';
import { DocViewModal, EmployeePick, HoldList, LinesTable, PartyBlock, printDoc, useEntry, useRowEdit, type Doc, type Line } from '@/features/trade';

const num = (v: string) => (v === '' ? 0 : Number(v));
let key = 1;

/** Point of Sales: scan, the row appears, take the money. */
export function PosPage() {
  const navigate = useNavigate();
  const e = useEntry('sale');
  const { units, categories } = useGroups();
  const [client, setClient] = useState<Client | null>(null);
  const [employee, setEmployee] = useState('');
  const [payMode, setPayMode] = useState('Cash');
  const [current, setCurrent] = useState<Item | null>(null);
  const [returning, setReturning] = useState(false);
  const [additional, setAdditional] = useState(false);
  const [qty, setQty] = useState(1);
  const [price, setPrice] = useState(0);
  const [disc, setDisc] = useState(0);
  const [shown, setShown] = useState<Doc | null>(null);

  const { editing, stop } = useRowEdit(
    e,
    (line, i) => {
      setCurrent(i);
      setQty(Math.abs(line.qty));
      setPrice(line.price);
      setDisc(line.discount);
    },
    () => setCurrent(null),
  );

  const choose = (i: Item, how: 'scan' | 'search') => {
    stop();
    setCurrent(i);
    setPrice(i.salesPrice);
    setQty(1);
    setDisc(0);
    if (how === 'scan') addRow(i, 1, i.salesPrice, 0, 'scan');
  };

  /** The same item at the same price and discount is one row: a second scan adds a piece. */
  const addRow = (i: Item, q: number, p: number, d: number, how: 'scan' | 'button') => {
    if (!(q > 0)) return toastError('Qty must be more than zero.');
    if (p < 0 || d < 0 || d > p) return toastError('Check the price and the discount.');
    const signed = returning ? -q : q;
    // A scan has already let go of the row it replaced (`stop`), so only the Update button changes one.
    if (editing && how === 'button') {
      const back = returning || editing.qty < 0;
      e.add({ ...editing, qty: back ? -q : q, price: p, discount: d });
      setCurrent(null);
      return;
    }
    const same = e.lines.find((l) => l.itemId === i.id && l.price === p && l.discount === d);
    if (same) e.setLines(e.lines.map((l) => (l === same ? { ...l, qty: l.qty + signed } : l)));
    else {
      const line: Line = { key: `p${key++}`, itemId: i.id, code: i.code, name: i.name, unit: nameOf(units, i.unitId), category: nameOf(categories, i.categoryId), qty: signed, damageQty: 0, price: p, discount: d, billingPrice: p, rsPrice: i.salesPrice, wsPrice: i.wholesalePrice, note: '' };
      e.add(line);
    }
    setCurrent(null);
  };

  const addCurrent = () => {
    if (!current) return toastError('Choose an item first: scan it or search it.');
    addRow(current, qty, price, disc, 'button');
  };

  const clear = () => {
    e.reset();
    setClient(null);
    setEmployee('');
    setPayMode('Cash');
    setCurrent(null);
    setReturning(false);
  };
  const finish = async (extra: { hold?: boolean }) => {
    const doc = await e.save({ clientId: client?.id ?? '', orderId: '', refId: '', employee, payMode, ...extra });
    if (doc) {
      setClient(null);
      setEmployee('');
      setReturning(false);
    }
    return doc;
  };

  const t = e.totals;
  const change = Math.max(0, e.cash - t.net);

  return (
    <>
      <PageHeader
        title="Point of Sales"
        description="Make a quick and instant sales transactions efficiently."
        brandTitle
        breadcrumb={[{ label: 'Dashboard', to: '/sales/dashboard' }, { label: 'Point Of Sales' }]}
        guide
        actions={
          <Button small icon={<ChevronDown size={14} />} aria-expanded={additional} onClick={() => setAdditional(!additional)}>
            Show Additional
          </Button>
        }
      />
      <div className="pos">
        <div className="stack">
          <PartyBlock kind="customer" client={client} onChange={setClient} quickLedgerLabel="Ledger" creditLimit compact />
          <section className="card">
            <div className="card__body stack">
              <ItemPicker onSelect={choose} chosen={current?.name} onUnchoose={() => { stop(); setCurrent(null); }} />
              {current && (
                <div className="grid grid--3">
                  <Field label="Item Code" required>{(id) => <TextInput id={id} readOnly value={current.code} />}</Field>
                  <Field label="Item Name">{(id) => <TextInput id={id} readOnly value={current.name} />}</Field>
                  <Field label="Qty">{(id) => <NumberInput id={id} min={0} value={qty || ''} onChange={(ev) => setQty(num(ev.target.value))} />}</Field>
                  {additional && <Field label="Sales Price">{(id) => <NumberInput id={id} min={0} step="0.01" value={price || ''} onChange={(ev) => setPrice(num(ev.target.value))} />}</Field>}
                  <Field label="Disc.">{(id) => <NumberInput id={id} min={0} step="0.01" value={disc || ''} placeholder="0" onChange={(ev) => setDisc(num(ev.target.value))} />}</Field>
                  <Field label="Stock">{(id) => <TextInput id={id} readOnly className={current.stock <= 0 ? 'input--danger' : undefined} value={String(current.stock)} />}</Field>
                </div>
              )}
              <div className="row">
                <Button variant="brand-outline" icon={<CirclePlus size={16} />} onClick={addCurrent}>
                  {editing ? 'Update Item' : 'Add Item'}
                </Button>
                <Button variant="dark" icon={<Scissors size={16} />} onClick={e.cut}>
                  Cut Item
                </Button>
                <Button variant={returning ? 'primary' : 'soft'} aria-pressed={returning} icon={<RotateCcw size={16} />} onClick={() => setReturning(!returning)}>
                  Return
                </Button>
              </div>
              {returning && <p className="muted">Return is on: items you add now are taken back, so they reduce the total.</p>}
            </div>
          </section>
          <LinesTable
            kind="sale"
            lines={e.lines}
            cols={['itemId', 'name', 'unit', 'qty', 'price', 'discount', 'afterDis', 'amount']}
            selected={e.selected}
            onSelect={e.setSelected}
            idHeader="Item Code"
            priceHeader="Sales Price"
          />
        </div>

        <section className="card pos__side">
          <div className="card__body stack">
            <p className="remarks__counts">
              Total Item: <b>{t.items}</b> &nbsp; Total Qty: <b>{t.qty}</b>
            </p>
            <div className="grid grid--2">
              <Field label="Total" required>{(id) => <TextInput id={id} readOnly value={formatFixed(t.total)} />}</Field>
              <Field label="Discount" required>{(id) => <TextInput id={id} readOnly value={formatFixed(e.discount)} />}</Field>
              <Field label="Discount(%)">{(id) => <NumberInput id={id} min={0} max={100} step="0.01" value={e.discountPct || ''} placeholder="0" onChange={(ev) => e.setDisc({ mode: 'pct', value: Math.min(100, num(ev.target.value)) })} />}</Field>
              <Field label="Discount">{(id) => <NumberInput id={id} min={0} step="0.01" value={e.discount || ''} placeholder="0" onChange={(ev) => e.setDisc({ mode: 'amount', value: num(ev.target.value) })} />}</Field>
            </div>
            <Field label="Net Total" required>{(id) => <TextInput id={id} readOnly value={formatFixed(t.net)} />}</Field>
            <div className="points">
              <div className="points__box">
                <span>Available</span>
                <b>0</b>
              </div>
              <Switch label="Use Points" checked={false} onChange={() => notInDesign('Points')} />
              <span>Use Points</span>
            </div>
            <Field label="Pay Mode">
              {(id) => <Select id={id} value={payMode} options={['Cash', 'Card', 'Mobile Banking'].map((v) => ({ value: v, label: v }))} onChange={(ev) => setPayMode(ev.target.value)} />}
            </Field>
            <Field label="Cash Amount" required>
              {(id) => (
                <div className="charges__cash">
                  <NumberInput id={id} min={0} step="0.01" value={e.cash || ''} readOnly={e.auto} placeholder="0" onChange={(ev) => e.setCashInput(num(ev.target.value))} />
                  <Check label="Auto" checked={e.auto} onChange={(ev) => e.setAuto(ev.target.checked)} />
                </div>
              )}
            </Field>
            <div className="grid grid--3">
              <Field label="Net Receive">{(id) => <TextInput id={id} readOnly value={formatFixed(Math.min(e.cash, t.net))} />}</Field>
              <Field label="Change">{(id) => <TextInput id={id} readOnly value={formatFixed(change)} />}</Field>
              <Field label="Due">{(id) => <TextInput id={id} readOnly className={t.due > 0 ? 'input--danger' : undefined} value={formatFixed(t.due)} />}</Field>
            </div>
            <EmployeePick value={employee} onChange={setEmployee} />
            <Check
              label="Send SMS"
              checked={e.sendSms}
              onChange={(ev) => {
                e.setSendSms(ev.target.checked);
                if (ev.target.checked) toast('SMS sending is not connected yet: nothing will be sent.');
              }}
            />
            <div className="action-bar pos__actions">
              <div className="row">
                <Button
                  variant="dark"
                  icon={<Printer size={16} />}
                  onClick={() => void finish({}).then((doc) => doc && printDoc(doc, toastError))}
                >
                  Save & Print
                </Button>
                <Button variant="primary" icon={<Printer size={16} />} onClick={() => void finish({}).then((doc) => doc && setShown(doc))}>
                  Save & Show
                </Button>
                <Button variant="success" icon={<Plus size={16} />} onClick={clear}>
                  New
                </Button>
                <Button variant="dark" icon={<List size={16} />} onClick={() => navigate('/sales/list')}>
                  View
                </Button>
              </div>
              <Button variant="violet" icon={<Pause size={16} />} onClick={() => void finish({ hold: true })}>
                Hold
              </Button>
            </div>
          </div>
        </section>
      </div>
      <HoldList
        version={e.version}
        onResume={(d) => {
          clear();
          e.load(d);
          if (d.clientId) clientsApi.get(d.clientId).then(setClient).catch((err) => toastError(messageOf(err)));
          setEmployee(d.employee);
          toast(`${d.invoiceNo} is back on the screen.`);
        }}
      />
      {shown && <DocViewModal doc={shown} onClose={() => setShown(null)} />}
    </>
  );
}
