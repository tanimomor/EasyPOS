const ONES = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

const join = (...parts: string[]) => parts.filter(Boolean).join(' ');

/** Counted the Bangladeshi way: hundred, thousand, lakh, crore. */
function words(n: number): string {
  if (n < 20) return ONES[n]!;
  if (n < 100) return join(TENS[Math.floor(n / 10)]!, ONES[n % 10]!);
  const [size, name] = n < 1_000 ? [100, 'Hundred'] : n < 100_000 ? [1_000, 'Thousand'] : n < 10_000_000 ? [100_000, 'Lakh'] : [10_000_000, 'Crore'];
  return join(words(Math.floor(n / size)), name, words(n % size));
}

/** 1140.5 -> "One Thousand One Hundred Forty Taka and Fifty Poisha Only" */
export function amountInWords(taka: number): string {
  const poisha = Math.round(Math.abs(taka) * 100);
  const whole = Math.floor(poisha / 100);
  const rest = poisha % 100;
  return join(taka < 0 && poisha ? 'Minus' : '', words(whole) || 'Zero', 'Taka', rest ? `and ${words(rest)} Poisha` : '', 'Only');
}
