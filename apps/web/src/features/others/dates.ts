import { isoDate } from '@/shared/lib/format';

/** "2026-12-08" plus some days, in the local time zone. */
export const addDays = (iso: string, days: number) => {
  const [y, m, d] = iso.split('-').map(Number);
  return isoDate(new Date(y!, m! - 1, d! + days));
};
