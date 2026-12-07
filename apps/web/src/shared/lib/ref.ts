import { isoDate } from './format';

const month = () => isoDate().slice(0, 7).replace('-', '');

/** "T-202612.17.1": a prefix, the month, a running number. */
export const makeRef = (prefix: string, seq: number) => `${prefix}-${month()}.${seq}.1`;
