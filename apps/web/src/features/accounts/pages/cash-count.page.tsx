import { useState } from 'react';
import { formatFixed, isoDate } from '@/shared/lib/format';
import { Button } from '@/shared/ui/button';
import { Field, NumberInput, TextInput } from '@/shared/ui/field';
import { PageHeader } from '@/shared/ui/page-header';
import { cashAdjustments, expenses, incomes } from '../accounts-data';

const NOTES = [1000, 500, 200, 100, 50, 20, 10, 5, 2, 1];
const n = (v: unknown) => Number(v) || 0;

/** Count the notes in the cash box and match them with the software. Nothing is saved. */
export function CashCountPage() {
  const [date, setDate] = useState(isoDate());
  const [mode, setMode] = useState<'notes' | 'total'>('notes');
  const [counts, setCounts] = useState<Record<string, number | ''>>({});
  const [total, setTotal] = useState<number | ''>('');
  const inc = incomes.useRows((s) => s.rows);
  const exp = expenses.useRows((s) => s.rows);
  const adj = cashAdjustments.useRows((s) => s.rows);

  // The cash book: cash income in, cash expense out, up to the date; a short cash is out, an excess is in.
  const upTo = <T extends { date: string }>(xs: T[]) => xs.filter((x) => x.date <= date);
  const software =
    upTo(inc).filter((v) => v.payType === 'Cash').reduce((a, v) => a + v.total, 0) -
    upTo(exp).filter((v) => v.payType === 'Cash').reduce((a, v) => a + v.total, 0) +
    upTo(adj).reduce((a, r) => a + n(r.excess) - n(r.short), 0);

  const counted = mode === 'total' ? n(total) : NOTES.reduce((a, d) => a + d * n(counts[d]), 0) + n(counts.coins);
  const touched = mode === 'total' ? total !== '' : Object.values(counts).some((v) => v !== '' && v !== undefined);
  const clear = () => {
    setCounts({});
    setTotal('');
  };
  return (
    <>
      <PageHeader title="Cash Count" description="Count the notes in the cash box and match with the software (nothing is saved)" />
      <section className="card" style={{ maxWidth: 760 }}>
        <div className="card__body stack">
          <div className="grid grid--2" style={{ alignItems: 'end' }}>
            <Field label="Date">{(id) => <TextInput id={id} type="date" value={date} onChange={(e) => setDate(e.target.value)} />}</Field>
            <div className="row">
              <Button variant={mode === 'notes' ? 'teal' : 'outline'} aria-pressed={mode === 'notes'} onClick={() => setMode('notes')}>
                Count the notes
              </Button>
              <Button variant={mode === 'total' ? 'teal' : 'outline'} aria-pressed={mode === 'total'} onClick={() => setMode('total')}>
                Total only
              </Button>
            </div>
          </div>
          {mode === 'notes' ? (
            <>
              <h3 className="record__section">How many of each note</h3>
              <div className="grid grid--4">
                {[...NOTES.map((d) => [String(d), `৳${d.toLocaleString('en-IN')}`] as const), ['coins', 'Coins (৳)'] as const].map(([key, label]) => (
                  <Field key={key} label={label}>
                    {(id) => <NumberInput id={id} min={0} placeholder="0" value={counts[key] ?? ''} onChange={(e) => setCounts((c) => ({ ...c, [key]: e.target.value === '' ? '' : Number(e.target.value) }))} />}
                  </Field>
                ))}
              </div>
            </>
          ) : (
            <Field label="Total cash counted">{(id) => <NumberInput id={id} min={0} value={total} onChange={(e) => setTotal(e.target.value === '' ? '' : Number(e.target.value))} />}</Field>
          )}
          <p className="hub hub--green hub__title" style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span>Total</span>
            <span>৳{formatFixed(counted)}</span>
          </p>
          <div className="grid grid--2">
            <div className="card stat">
              <div>
                <p className="stat__label">Cash in Hand (Software)</p>
                <p className="stat__value">৳{formatFixed(software)}</p>
                <p className="stat__note">Cashbook closing on the selected date</p>
              </div>
            </div>
            <div className="card stat">
              <div>
                <p className="stat__label">Difference (Count - Software)</p>
                <p className="stat__value" style={touched && counted !== software ? { color: counted > software ? 'var(--color-success)' : 'var(--color-danger)' } : undefined}>{touched ? formatFixed(counted - software) : '-'}</p>
              </div>
            </div>
          </div>
          <div>
            <Button variant="outline" onClick={clear}>
              Clear
            </Button>
          </div>
        </div>
      </section>
    </>
  );
}
