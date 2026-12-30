/**
 * Exact integer-paisa helpers for Decimal(14,2) money strings.
 * Avoids floating-point arithmetic for financial totals.
 */

export function toPaisa(amount: string): bigint {
  const cleaned = amount.trim();
  if (!/^-?\d+(\.\d{1,2})?$/.test(cleaned)) return 0n;
  const negative = cleaned.startsWith('-');
  const unsigned = negative ? cleaned.slice(1) : cleaned;
  const [whole, frac = ''] = unsigned.split('.');
  const paddedFrac = (frac + '00').slice(0, 2);
  const value = BigInt(whole) * 100n + BigInt(paddedFrac);
  return negative ? -value : value;
}

export function fromPaisa(paisa: bigint): string {
  const negative = paisa < 0n;
  const abs = negative ? -paisa : paisa;
  const whole = abs / 100n;
  const frac = (abs % 100n).toString().padStart(2, '0');
  return `${negative ? '-' : ''}${whole.toString()}.${frac}`;
}

export function sumAmounts(amounts: string[]): string {
  const total = amounts.reduce((acc, item) => acc + toPaisa(item), 0n);
  return fromPaisa(total);
}

export function formatBDT(amount: string): string {
  const paisa = toPaisa(amount);
  const negative = paisa < 0n;
  const abs = negative ? -paisa : paisa;
  const whole = (abs / 100n).toString();
  const formattedWhole = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${negative ? '-' : ''}৳${formattedWhole}`;
}
