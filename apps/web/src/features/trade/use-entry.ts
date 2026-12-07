import { useState } from 'react';
import { isoDate } from '@/shared/lib/format';
import { toast, toastError } from '@/shared/ui/toast';
import { KIND_TITLE } from './doc-html';
import { useTradeStore } from './trade-store';
import { amountOf, pctOf, totalsOf } from './calc';
import type { Doc, DocDraft, DocKind, Line } from './types';

/**
 * The state every entry screen shares: the rows, the chosen row, the charges under the list,
 * and the totals worked out from them. Money boxes that are worked out are not state.
 */
export function useEntry(kind: DocKind) {
  const [lines, setLines] = useState<Line[]>([]);
  const [selected, setSelected] = useState('');
  const [transport, setTransport] = useState(0);
  const [others, setOthers] = useState(0);
  const [disc, setDisc] = useState<{ mode: 'pct' | 'amount'; value: number }>({ mode: 'pct', value: 0 });
  const [cashInput, setCashInput] = useState(0);
  const [auto, setAuto] = useState(false);
  const [remarks, setRemarks] = useState('');
  const [sendSms, setSendSms] = useState(false);
  const [date, setDate] = useState(isoDate());

  const base = totalsOf(kind, lines, { transport: 0, others: 0, discount: 0, cash: 0 });
  const discount = disc.mode === 'pct' ? amountOf(disc.value, base.total) : disc.value;
  const discountPct = disc.mode === 'pct' ? disc.value : pctOf(disc.value, base.total);
  const pre = totalsOf(kind, lines, { transport, others, discount, cash: 0 });
  const cash = auto ? pre.net : cashInput;
  const totals = totalsOf(kind, lines, { transport, others, discount, cash });

  const add = (line: Line) => setLines((l) => [...l, line]);
  const cut = () => {
    if (!selected) return toastError('Click a row in the list first, then press Cut.');
    setLines((l) => l.filter((x) => x.key !== selected));
    setSelected('');
  };
  const reset = () => {
    setLines([]);
    setSelected('');
    setTransport(0);
    setOthers(0);
    setDisc({ mode: 'pct', value: 0 });
    setCashInput(0);
    setAuto(false);
    setRemarks('');
    setSendSms(false);
    setDate(isoDate());
  };

  const draft = (extra: Pick<DocDraft, 'clientId' | 'orderId' | 'refId' | 'employee'> & { hold?: boolean; payMode?: string }): DocDraft => ({
    kind,
    date,
    lines,
    remarks,
    sendSms,
    transport,
    others,
    discountPct,
    discount,
    cash,
    ...extra,
  });

  /** Save the document. On success the screen is emptied for the next one and the saved document is returned. */
  const save = (extra: Parameters<typeof draft>[0]): Doc | null => {
    const r = useTradeStore.getState().submitDoc(draft(extra));
    if (!r.ok) {
      toastError(r.error);
      return null;
    }
    toast(`${KIND_TITLE[kind]} ${r.value.invoiceNo} ${r.value.status === 'Hold' ? 'put on hold' : 'saved'}.`);
    reset();
    return r.value;
  };

  /** Fill the screen from a saved document, for a sale that was put on hold. */
  const load = (d: Doc) => {
    setLines(d.lines);
    setSelected('');
    setTransport(d.transport);
    setOthers(d.others);
    setDisc({ mode: 'amount', value: d.discount });
    setCashInput(d.cash);
    setAuto(false);
    setRemarks(d.remarks);
    setDate(d.date);
  };

  return {
    load, save, lines, setLines, selected, setSelected, add, cut, reset, draft, totals, base,
    transport, setTransport, others, setOthers, discount, discountPct, setDisc, cash, setCashInput, auto, setAuto,
    remarks, setRemarks, sendSms, setSendSms, date, setDate,
  };
}

export type Entry = ReturnType<typeof useEntry>;
