import { useState } from 'react';
import { messageOf } from '@/shared/api/http';
import { formatDate, formatFixed } from '@/shared/lib/format';
import { toastError } from '@/shared/ui/toast';
import { tradeApi } from '../trade-api';
import { useDocs } from '../use-docs';
import type { Doc } from '../types';

/** "Hold Invoice List": sales that were parked. Choosing one brings it back to the screen. */
export function HoldList({ onResume, version }: { onResume: (doc: Doc) => void; version: number }) {
  const [resumed, setResumed] = useState(0);
  const holds = useDocs('sale', 'Hold', version + resumed);
  const resume = async (id: string) => {
    try {
      onResume(await tradeApi.resume(id));
    } catch (err) {
      toastError(messageOf(err));
    }
    setResumed((n) => n + 1);
  };
  return (
    <section className="card card--accent">
      <header className="card__head">
        <h2 style={{ fontSize: 'var(--text-strong)', fontWeight: 700 }}>Hold Invoice List:</h2>
      </header>
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>Invoice No</th>
              <th>Client Name</th>
              <th className="num">Net Total</th>
              <th>Date</th>
              <th>Entry By</th>
            </tr>
          </thead>
          <tbody>
            {holds.length === 0 && (
              <tr>
                <td className="table__empty" colSpan={5}>
                  No held invoices
                </td>
              </tr>
            )}
            {holds.map((d) => (
              <tr key={d.id}>
                <td>
                  <button type="button" className="linkish" title="Bring this invoice back to the screen" onClick={() => void resume(d.id)}>
                    {d.invoiceNo}
                  </button>
                </td>
                <td>{d.clientName}</td>
                <td className="num">{formatFixed(d.net)}</td>
                <td>{formatDate(d.date)}</td>
                <td>{d.entry}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
