/** 1250 -> "1,250"; 580 -> "580". Items in the designs show plain numbers. */
export const formatNumber = (n: number) => n.toLocaleString('en-IN');

/** 500 -> "500.00" (the Item Barcode Change prices). */
export const formatFixed = (n: number) => n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** "2026-12-06" for a date, in the local time zone. */
export const isoDate = (d = new Date()) => {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

/** "2026-12-05" -> "5/12/2026", the way the lists show dates. */
export const formatDate = (iso: string) => {
  const [y, m, d] = iso.split('-');
  return y && m && d ? `${Number(d)}/${Number(m)}/${y}` : iso;
};
