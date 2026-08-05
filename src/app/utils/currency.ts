export const RUPEE = '\u20b9';

const LOCALE = 'en-IN';

export interface AmountFormatOptions {
  /** Fixed number of fraction digits. Defaults to 2, or to locale defaults when `grouped` is set. */
  decimals?: number;
  /** Use Indian digit grouping (1,23,456) instead of a plain fixed-point string. */
  grouped?: boolean;
}

const toNumber = (value: number | string | null | undefined): number => {
  const parsed = typeof value === 'number' ? value : parseFloat(String(value ?? ''));
  return Number.isFinite(parsed) ? parsed : 0;
};

export function formatAmount(
  value: number | string | null | undefined,
  { decimals, grouped = false }: AmountFormatOptions = {}
): string {
  const amount = toNumber(value);

  if (!grouped) return amount.toFixed(decimals ?? 2);

  if (decimals === undefined) return amount.toLocaleString(LOCALE);

  return amount.toLocaleString(LOCALE, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function formatCurrency(
  value: number | string | null | undefined,
  options: AmountFormatOptions = {}
): string {
  return `${RUPEE}${formatAmount(value, options)}`;
}
