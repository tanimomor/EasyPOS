import { isPoisha } from '@easypos/shared';

/** Throws if an amount is not a whole number of poisha. Call it where an amount enters the system. */
export function assertPoisha(value: unknown, what = 'amount'): number {
  if (!isPoisha(value)) throw new TypeError(`${what} must be a whole number of poisha`);
  return value;
}
