import { useEffect, useRef, useState } from 'react';
import { messageOf } from '@/shared/api/http';
import { isoDate } from '@/shared/lib/format';
import { toast, toastError } from '@/shared/ui/toast';
import { KIND_TITLE } from './doc-html';
import { tradeApi } from './trade-api';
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
  const [invoiceNo, setInvoiceNo] = useState('');
  /** Counts the saves, so lists on the screen know to ask again. */
  const [version, setVersion] = useState(0);
  const saving = useRef(false);

  // The number the next document is expected to get. The server gives the real one when it is saved.
  useEffect(() => {
    let current = true;
    tradeApi
      .nextInvoice(kind)
      .then((n) => current && setInvoiceNo(n))
      .catch((err) => current && toastError(messageOf(err)));
    return () => {
      current = false;
    };
  }, [kind, version]);

  const base = totalsOf(kind, lines, { transport: 0, others: 0, discount: 0, cash: 0 });
  const discount = disc.mode === 'pct' ? amountOf(disc.value, base.total) : disc.value;
  const discountPct = disc.mode === 'pct' ? disc.value : pctOf(disc.value, base.total);
  const pre = totalsOf(kind, lines, { transport, others, discount, cash: 0 });
  const cash = auto ? pre.net : cashInput;
  const totals = totalsOf(kind, lines, { transport, others, discount, cash });

  /** Adds a row, or puts it in place of the row with the same key (a row that was brought back to be changed). */
  const add = (line: Line) => {
    setLines((l) => (l.some((x) => x.key === line.key) ? l.map((x) => (x.key === line.key ? line : x)) : [...l, line]));
    setSelected('');
  };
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
    lines,
    remarks,
    transport,
    others,
    discount,
    cash,
    ...extra,
  });

  /** Save the document. On success the screen is emptied for the next one and the saved document is returned. `replaceId` writes over that document. */
  const save = async (extra: Parameters<typeof draft>[0], replaceId?: string): Promise<Doc | null> => {
    // A second press while the first is on its way must not make a second invoice.
    if (saving.current) return null;
    if (lines.length === 0) {
      toastError('Add at least one item to the list first.');
      return null;
    }
    saving.current = true;
    try {
      const doc = await (replaceId ? tradeApi.update(replaceId, draft(extra)) : tradeApi.create(draft(extra)));
      toast(`${KIND_TITLE[kind]} ${doc.invoiceNo} ${doc.status === 'Hold' ? 'put on hold' : 'saved'}.`);
      reset();
      setVersion((v) => v + 1);
      return doc;
    } catch (err) {
      toastError(messageOf(err));
      return null;
    } finally {
      saving.current = false;
    }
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
    load, save, invoiceNo, version, lines, setLines, selected, setSelected, add, cut, reset, draft, totals, base,
    transport, setTransport, others, setOthers, discount, discountPct, setDisc, cash, setCashInput, auto, setAuto,
    remarks, setRemarks, sendSms, setSendSms, date, setDate,
  };
}

export type Entry = ReturnType<typeof useEntry>;
