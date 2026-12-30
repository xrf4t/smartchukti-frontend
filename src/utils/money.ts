/**
 * Exact integer-paisa helpers for Decimal(14,2) money strings.
 * Avoids floating-point arithmetic for financial totals.
 */

const DECIMAL_RE = /^-?\d+(\.\d{1,2})?$/;

export function parsePaisa(amount: string): bigint | null {
  const cleaned = amount.trim();
  if (!DECIMAL_RE.test(cleaned)) return null;
  const negative = cleaned.startsWith('-');
  const unsigned = negative ? cleaned.slice(1) : cleaned;
  const [whole, frac = ''] = unsigned.split('.');
  const paddedFrac = (frac + '00').slice(0, 2);
  const value = BigInt(whole) * 100n + BigInt(paddedFrac);
  if (value === 0n) return 0n;
  return negative ? -value : value;
}

export function isValidAmount(amount: string): boolean {
  return parsePaisa(amount) !== null;
}

export function toPaisa(amount: string): bigint {
  const parsed = parsePaisa(amount);
  if (parsed === null) {
    throw new RangeError(`Invalid decimal amount: "${amount}"`);
  }
  return parsed;
}

export function fromPaisa(paisa: bigint): string {
  if (paisa === 0n) return '0.00';
  const negative = paisa < 0n;
  const abs = negative ? -paisa : paisa;
  const whole = abs / 100n;
  const frac = (abs % 100n).toString().padStart(2, '0');
  return `${negative ? '-' : ''}${whole.toString()}.${frac}`;
}

export function trySumAmounts(amounts: string[]): string | null {
  let total = 0n;
  for (const item of amounts) {
    const parsed = parsePaisa(item);
    if (parsed === null) return null;
    total += parsed;
  }
  return fromPaisa(total);
}

export function sumAmounts(amounts: string[]): string {
  return trySumAmounts(amounts) ?? '';
}

function formatBangladeshiGrouping(digits: string): string {
  if (digits.length <= 3) return digits;
  const lastThree = digits.slice(-3);
  const remaining = digits.slice(0, -3);
  const groupedRemaining = remaining.replace(/\B(?=(\d{2})+(?!\d))/g, ',');
  return `${groupedRemaining},${lastThree}`;
}

export function formatBDT(amount: string): string {
  const paisa = parsePaisa(amount);
  if (paisa === null) return '—';
  const negative = paisa < 0n;
  const abs = negative ? -paisa : paisa;
  const whole = (abs / 100n).toString();
  const frac = abs % 100n;
  const formattedWhole = formatBangladeshiGrouping(whole);
  const formattedFrac = frac > 0n ? `.${frac.toString().padStart(2, '0')}` : '';
  return `${negative ? '-' : ''}৳${formattedWhole}${formattedFrac}`;
}
