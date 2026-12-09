import { List, Plus, Printer, Save, Scissors, Trash2 } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { formatFixed } from '../lib/format';
import { nextRef, type Collection, type HasId } from '../lib/local-collection';
import { esc, POPUP_BLOCKED, printDocument } from '../lib/print';
import { Button } from './button';
import { Card } from './card';
import { CollapseSection } from './collapse-section';
import { Field, NumberInput } from './field';
import { PageHeader } from './page-header';
import { Sections, type Draft, type Section, type Value } from './record-form';
import { toast, toastError } from './toast';

/** One row of an invoice: an item (or a service) with its numbers. */
export type Line = Record<string, Value>;

export interface LineColumn {
  key: string;
  label: string;
  numeric?: boolean;
}

/** count: items, qty, total. full: transport, discount, cash, due. total: one total amount. pay: total, payment, due. */
export type TotalsMode = 'count' | 'full' | 'total' | 'pay';

interface LinesFormProps<T extends HasId> {
  title: string;
  description?: ReactNode;
  collection: Collection<T>;
  refPrefix: string;
  /** A new record without its lines; the form adds `lines` and the sums. */
  blank: (ref: string) => Draft;
  header: Section[] | ((draft: Draft) => Section[]);
  /** Fields worked out from the others after each change (a name from an id). */
  derive?: (draft: Draft) => Draft;
  /** What goes above the entry strip (the customer picker). */
  partySlot?: (draft: Draft, set: (key: string, v: Value) => void) => ReactNode;
  /** The strip that makes one line; call `add` with it. */
  entry: (add: (line: Line) => void, draft: Draft) => ReactNode;
  columns: LineColumn[];
  /** The line's amount is its `qty` times this key (empty: lines carry no money). */
  priceKey?: string;
  /** Which number the price multiplies (default `qty`; a damage uses `damageQty`). */
  qtyKey?: string;
  totals: TotalsMode;
  /** Fields under the lines on the left (Remarks, Damage Type). */
  footer?: Section[];
  listPath: string;
  submitLabel?: string;
  /** Called with the finished record; may return a message for the person. */
  noun: string;
  /** What names a saved record in the message. */
  refKey?: string;
  /** A warning bar above the entry strip. */
  warning?: string;
  extraButtons?: ReactNode;
}

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const num = (v: Value | undefined) => (typeof v === 'number' ? v : Number(v) || 0);

/** The totals of an invoice: what the lines add up to, then transport, discount and what is paid. */
export function totalsOf(lines: Line[], priceKey: string | undefined, d: Draft, qtyKey = 'qty') {
  const total = priceKey ? sum(lines.map((l) => num(l[qtyKey]) * num(l[priceKey]))) : 0;
  const discountAmt = d.discountPct !== '' && d.discountPct !== undefined ? Math.round((total * num(d.discountPct)) / 100) : num(d.discountAmt);
  const net = Math.max(0, total + num(d.transport) + num(d.others) - discountAmt);
  const cash = d.cashAuto === true ? net : num(d.cash);
  return { total, discountAmt, net, cash, due: net - cash, items: lines.length, qty: sum(lines.map((l) => num(l.qty))) };
}

/** An invoice screen of Others: header fields, an entry strip, the list of lines, the sums and the buttons. */
export function LinesForm<T extends HasId>(props: LinesFormProps<T>) {
  const { title, description, collection, refPrefix, blank, columns, priceKey, totals, listPath, submitLabel = 'Submit', noun, refKey = 'invoice' } = props;
  const rows = collection.useRows((s) => s.rows);
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const editId = params.get('edit') ?? '';
  const editing = editId ? rows.find((r) => r.id === editId) : undefined;
  const fresh = () => blank(nextRef(refPrefix, collection.all().length));
  const [draft, setDraft] = useState<Draft>(() => (editing ? { ...(editing as unknown as Draft) } : fresh()));
  const [lines, setLines] = useState<Line[]>(() => ((editing as unknown as { lines?: Line[] })?.lines ?? []).slice());
  const [loaded, setLoaded] = useState(editId);
  if (editing && loaded !== editId) {
    setLoaded(editId);
    setDraft({ ...(editing as unknown as Draft) });
    setLines(((editing as unknown as { lines?: Line[] }).lines ?? []).slice());
  }
  const set = (k: string, v: Value) =>
    setDraft((d) => {
      const next = k === 'discountPct' ? { ...d, discountPct: v } : k === 'discountAmt' ? { ...d, discountAmt: v, discountPct: '' } : { ...d, [k]: v };
      return props.derive ? props.derive(next) : next;
    });
  const sums = totalsOf(lines, priceKey, draft, props.qtyKey);
  const header = typeof props.header === 'function' ? props.header(draft) : props.header;

  const reset = () => {
    setDraft(fresh());
    setLines([]);
    setLoaded('');
    if (editId) setParams({}, { replace: true });
  };

  const submit = () => {
    const missing = header.flatMap((s) => s.fields).find((f) => f.required && (draft[f.key] === '' || draft[f.key] === undefined));
    if (missing) return toastError(`${missing.label} is required.`);
    if (lines.length === 0) return toastError('Add at least one item.');
    const record = { ...draft, lines, itemCount: sums.items, totalQty: sums.qty, total: sums.total, net: totals === 'pay' ? sums.total : sums.net, cash: totals === 'pay' ? num(draft.cash) : sums.cash, due: totals === 'pay' ? Math.max(0, sums.total - num(draft.cash)) : sums.due, discountAmt: sums.discountAmt };
    if (editing) collection.useRows.getState().update(editing.id, record as unknown as Partial<T>);
    else collection.useRows.getState().add(record as unknown as Omit<T, 'id'>);
    toast(`${noun} ${String(draft[refKey] ?? '')} ${editing ? 'updated' : 'saved'}.`);
    reset();
  };

  const print = () => {
    const head = header.flatMap((s) => s.fields).filter((f) => draft[f.key] !== '' && draft[f.key] !== undefined && f.kind !== 'check');
    const body =
      `<h3>${esc(title)}</h3>` +
      head.map((f) => `<p><b>${esc(f.label)}:</b> ${esc(String(draft[f.key]))}</p>`).join('') +
      `<table border="1" cellspacing="0" cellpadding="4"><tr>${columns.map((c) => `<th>${esc(c.label)}</th>`).join('')}</tr>` +
      lines.map((l) => `<tr>${columns.map((c) => `<td>${esc(String(l[c.key] ?? ''))}</td>`).join('')}</tr>`).join('') +
      `</table>` +
      (priceKey ? `<p><b>Net total:</b> ${formatFixed(sums.net)}</p>` : '');
    if (!printDocument(title, body)) toastError(POPUP_BLOCKED);
  };

  return (
    <>
      <PageHeader title={title} description={description} brandTitle guide />
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <CollapseSection title="Invoice Details">
          <div className="stack">
            <Sections sections={header} draft={draft} set={set} />
          </div>
        </CollapseSection>
        <Card>
          <div className="stack">
            {props.partySlot?.(draft, set)}
            {props.warning && <p className="record__warning">{props.warning}</p>}
            {props.entry((line) => setLines((ls) => [...ls, line]), draft)}
            <div className="table-card card">
              <header className="card__head">
                <strong>
                  List of Items <span className="badge badge--neutral">{lines.length}</span>
                </strong>
              </header>
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>SL</th>
                      {columns.map((c) => (
                        <th key={c.key} className={c.numeric ? 'num' : undefined}>
                          {c.label}
                        </th>
                      ))}
                      <th aria-label="Remove" />
                    </tr>
                  </thead>
                  <tbody>
                    {lines.map((l, i) => (
                      <tr key={i}>
                        <td>{i + 1}</td>
                        {columns.map((c) => (
                          <td key={c.key} className={c.numeric ? 'num' : undefined}>
                            {String(l[c.key] ?? '')}
                          </td>
                        ))}
                        <td>
                          <Button small icon={<Trash2 size={14} />} aria-label={`Remove line ${i + 1}`} onClick={() => setLines((ls) => ls.filter((_, k) => k !== i))} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </Card>
        <Card>
          <div className={totals === 'full' ? 'record__split' : 'stack'}>
            <div className="stack">
              {totals === 'total' || totals === 'pay' ? (
                <div className="grid grid--3">
                  <Field label="Total Amount">{(id) => <input id={id} className="input" readOnly value={formatFixed(sums.total)} />}</Field>
                  {totals === 'pay' && (
                    <>
                      <Field label="Payment">{(id) => <NumberInput id={id} min={0} value={draft.cash === '' ? '' : num(draft.cash)} onChange={(e) => set('cash', e.target.value === '' ? '' : Number(e.target.value))} />}</Field>
                      <Field label="Due">{(id) => <input id={id} className="input record__due" readOnly value={formatFixed(Math.max(0, sums.total - num(draft.cash)))} />}</Field>
                    </>
                  )}
                </div>
              ) : totals === 'count' ? (
                <div className="grid grid--3">
                  <Field label="Number of Item">{(id) => <input id={id} className="input" readOnly value={sums.items} />}</Field>
                  <Field label="Qty of Item">{(id) => <input id={id} className="input" readOnly value={sums.qty} />}</Field>
                  {priceKey && <Field label="Total Amount">{(id) => <input id={id} className="input" readOnly value={formatFixed(sums.total)} />}</Field>}
                </div>
              ) : (
                <p className="muted">
                  Number of Item: <b>{sums.items}</b> &nbsp; Total Qty: <b>{sums.qty}</b>
                </p>
              )}
              {props.footer && <Sections sections={props.footer} draft={draft} set={set} />}
            </div>
            {totals === 'full' && (
              <div className="record__sums">
                <Field label="Total">{(id) => <input id={id} className="input" readOnly value={formatFixed(sums.total)} />}</Field>
                <Field label="Transport">{(id) => <NumberInput id={id} min={0} value={draft.transport === '' ? '' : num(draft.transport)} onChange={(e) => set('transport', e.target.value === '' ? '' : Number(e.target.value))} />}</Field>
                <Field label="Other's">{(id) => <NumberInput id={id} min={0} value={draft.others === '' ? '' : num(draft.others)} onChange={(e) => set('others', e.target.value === '' ? '' : Number(e.target.value))} />}</Field>
                <Field label="Discount (%)">{(id) => <NumberInput id={id} min={0} max={100} value={draft.discountPct === '' ? '' : num(draft.discountPct)} onChange={(e) => set('discountPct', e.target.value === '' ? '' : Number(e.target.value))} />}</Field>
                <Field label="Discount Amount">{(id) => <NumberInput id={id} min={0} value={sums.discountAmt || ''} onChange={(e) => set('discountAmt', e.target.value === '' ? '' : Number(e.target.value))} />}</Field>
                <Field label="Net Total">{(id) => <input id={id} className="input" readOnly value={formatFixed(sums.net)} />}</Field>
                <Field label="Cash Amount">
                  {(id) => (
                    <div className="row">
                      <NumberInput id={id} min={0} readOnly={draft.cashAuto === true} value={sums.cash || ''} onChange={(e) => set('cash', e.target.value === '' ? '' : Number(e.target.value))} />
                      <label className="check">
                        <input type="checkbox" checked={draft.cashAuto === true} onChange={(e) => set('cashAuto', e.target.checked)} />
                        Auto
                      </label>
                    </div>
                  )}
                </Field>
                <Field label="Due">{(id) => <input id={id} className="input record__due" readOnly value={formatFixed(sums.due)} />}</Field>
              </div>
            )}
          </div>
        </Card>
        <div className="row">
          <Button variant="primary" type="submit" icon={<Save size={16} />}>
            {editing ? 'Update' : submitLabel}
          </Button>
          <Button variant="dark" icon={<Printer size={16} />} onClick={print}>
            Print
          </Button>
          <Button variant="success" icon={<Plus size={16} />} onClick={reset}>
            New
          </Button>
          <Button variant="dark" icon={<List size={16} />} onClick={() => navigate(listPath)}>
            View
          </Button>
          {props.extraButtons}
        </div>
      </form>
    </>
  );
}

/** The "Add" and "Cut" buttons under an entry strip. */
export function AddCut({ onAdd, onCut }: { onAdd: () => void; onCut: () => void }) {
  return (
    <div className="row">
      <Button variant="brand-outline" small icon={<Plus size={14} />} onClick={onAdd}>
        Add
      </Button>
      <Button variant="outline" small icon={<Scissors size={14} />} onClick={onCut}>
        Cut
      </Button>
    </div>
  );
}
