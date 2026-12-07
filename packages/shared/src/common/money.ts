/**
 * Money is an integer in poisha (1 taka = 100 poisha), never a float.
 * Quantities are integers too.
 */
export const POISHA_PER_TAKA = 100;

export function isPoisha(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value);
}

/** 12500000 -> "৳1,25,000" (lakh grouping). */
export function formatTaka(poisha: number): string {
  const sign = poisha < 0 ? '-' : '';
  const abs = Math.abs(poisha);
  const taka = Math.floor(abs / POISHA_PER_TAKA);
  const rest = abs % POISHA_PER_TAKA;
  const digits = String(taka);
  const grouped = digits.length <= 3 ? digits : `${digits.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',')},${digits.slice(-3)}`;
  return `${sign}৳${grouped}${rest ? `.${String(rest).padStart(2, '0')}` : ''}`;
}
