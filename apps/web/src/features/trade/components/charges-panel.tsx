import { Check, NumberInput, Switch, TextInput } from '@/shared/ui/field';
import { Button } from '@/shared/ui/button';
import { ChevronDown } from 'lucide-react';
import { notInDesign } from '@/shared/ui/toast';
import { formatFixed } from '@/shared/lib/format';
import type { Entry } from '../use-entry';
import { TotalRow } from './total-row';

const num = (v: string) => (v === '' ? 0 : Number(v));

interface Props {
  entry: Entry;
  /** Purchase shows "Total Billing Amount" above the total. */
  billing?: boolean;
  discountLabel?: string;
  /** Sales: a read-only "Discount" row with what the rows took off, shown after the Total. */
  rowDiscount?: number;
  /** Sales: Transport and Other's are hidden until "Show Additional" is pressed. */
  additional?: { open: boolean; onToggle: () => void };
  /** Sales: the "Available points" box and the "Use Points" switch. */
  points?: boolean;
}

/** Under the list: total, transport, other's, special discount, net total, cash with "Auto", due. */
export function ChargesPanel({ entry: e, billing, discountLabel = 'Special Discount (%)', rowDiscount, additional, points }: Props) {
  const showExtra = !additional || additional.open;
  const out = (value: number, danger?: boolean) => (id: string) => <TextInput id={id} readOnly className={danger && value > 0 ? 'input--danger' : undefined} value={formatFixed(value)} />;
  return (
    <div className="charges">
      {additional && (
        <div className="charges__toggle">
          <Button small icon={<ChevronDown size={14} />} aria-expanded={additional.open} onClick={additional.onToggle}>
            Show Additional
          </Button>
        </div>
      )}
      {billing && <TotalRow label="Total Billing Amount">{out(e.totals.billingTotal)}</TotalRow>}
      <TotalRow label="Total">{out(e.totals.total)}</TotalRow>
      {rowDiscount !== undefined && <TotalRow label="Discount">{out(rowDiscount)}</TotalRow>}
      {showExtra && <TotalRow label="Transport">{(id) => <NumberInput id={id} min={0} step="0.01" value={e.transport || ''} onChange={(ev) => e.setTransport(num(ev.target.value))} />}</TotalRow>}
      {showExtra && <TotalRow label="Other's">{(id) => <NumberInput id={id} min={0} step="0.01" value={e.others || ''} onChange={(ev) => e.setOthers(num(ev.target.value))} />}</TotalRow>}
      <TotalRow label={discountLabel}>
        {(id) => (
          <div className="grid grid--2">
            <NumberInput id={id} min={0} max={100} step="0.01" aria-label="Discount percent" value={e.discountPct || ''} onChange={(ev) => e.setDisc({ mode: 'pct', value: Math.min(100, num(ev.target.value)) })} />
            <NumberInput min={0} step="0.01" aria-label="Discount amount" value={e.discount || ''} onChange={(ev) => e.setDisc({ mode: 'amount', value: num(ev.target.value) })} />
          </div>
        )}
      </TotalRow>
      <TotalRow label="Net Total" divider>{out(e.totals.net)}</TotalRow>
      {points && (
        <div className="points">
          <div className="points__box">
            <span>Available</span>
            <b>0</b>
          </div>
          <Switch label="Use Points" checked={false} onChange={() => notInDesign('Points')} />
          <span>Use Points</span>
        </div>
      )}
      <TotalRow label="Cash Amount" divider>
        {(id) => (
          <div className="charges__cash">
            <NumberInput id={id} min={0} step="0.01" value={e.cash || ''} readOnly={e.auto} onChange={(ev) => e.setCashInput(num(ev.target.value))} />
            <Check label="Auto" checked={e.auto} onChange={(ev) => e.setAuto(ev.target.checked)} />
          </div>
        )}
      </TotalRow>
      <TotalRow label="Due" divider>{out(e.totals.due, true)}</TotalRow>
    </div>
  );
}
