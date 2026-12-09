import { useEffect } from 'react';
import { isoDate } from '@/shared/lib/format';
import { mbEntries, mbPeople, mbServices, mbSettings, type MbEntry, type MbService } from './others-data';

export const MB_TYPES = ['Cash In', 'Cash Out', 'Send Money', 'B2B Buy', 'B2B Sell', 'Load/Card Sell', 'Load/Card Buy', 'Due Collect', 'Due Pay', 'Balance Adjust'] as const;
export type MbType = (typeof MB_TYPES)[number];

const DEFAULT_SERVICES: Array<[string, string]> = [
  ['bKash', 'Mobile Banking'],
  ['Nagad', 'Mobile Banking'],
  ['Rocket', 'Mobile Banking'],
  ['Upay', 'Mobile Banking'],
  ['Flexiload', 'Recharge'],
  ['Minute Card', 'Recharge'],
  ['MB Card', 'Recharge'],
];

/** The services of the module; a shop that has none yet gets the usual seven the first time a screen opens. */
export function useMbServices(): MbService[] {
  const rows = mbServices.useRows((s) => s.rows);
  useEffect(() => {
    if (mbServices.all().length === 0) {
      DEFAULT_SERVICES.slice()
        .reverse()
        .forEach(([name, type], i) => mbServices.useRows.getState().add({ name, type, number: '', opening: 0, openingDate: isoDate(), order: DEFAULT_SERVICES.length - i, active: true }));
    }
  }, []);
  return [...rows].sort((a, b) => Number(a.order) - Number(b.order));
}

/** What one entry does to the service's e-money and to the hand cash. */
export function effectOf(type: string, amount: number): { service: number; cash: number } {
  switch (type) {
    case 'Cash In':
    case 'Send Money':
    case 'B2B Sell':
    case 'Load/Card Sell':
      return { service: -amount, cash: amount };
    case 'Cash Out':
    case 'B2B Buy':
    case 'Load/Card Buy':
      return { service: amount, cash: -amount };
    case 'Due Collect':
      return { service: 0, cash: amount };
    case 'Due Pay':
      return { service: 0, cash: -amount };
    default:
      return { service: amount, cash: 0 };
  }
}

export const serviceBalance = (s: MbService, entries: MbEntry[]) => (Number(s.opening) || 0) + entries.filter((e) => e.serviceId === s.id).reduce((a, e) => a + e.serviceDelta, 0);

export function useHandCash(): number {
  const entries = mbEntries.useRows((s) => s.rows);
  const settings = mbSettings.useRows((s) => s.rows)[0];
  return (settings?.handCashOpening ?? 0) + entries.reduce((a, e) => a + e.cash, 0);
}

/** Write one entry and keep the due book in step. */
export function recordEntry(e: Omit<MbEntry, 'id'>, party?: { name: string; mobile: string }) {
  mbEntries.useRows.getState().add(e);
  if (e.due > 0 && party?.name) {
    const kind = e.type === 'Cash In' || e.type === 'Send Money' || e.type === 'B2B Sell' || e.type === 'Load/Card Sell' || e.type === 'Due Collect' ? 'Receivable' : 'Payable';
    const there = mbPeople.all().find((p) => p.name.toLowerCase() === party.name.toLowerCase() && p.kind === kind);
    if (there) mbPeople.useRows.getState().update(there.id, { amount: there.amount + e.due, lastEntry: e.at });
    else mbPeople.useRows.getState().add({ name: party.name, mobile: party.mobile, kind, amount: e.due, lastEntry: e.at, active: true });
  }
}
