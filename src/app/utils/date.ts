const LOCALE = 'en-IN';

export type DateInput = Date | string | number;

export type DateVariant = 'numeric' | 'medium' | 'long';

const DATE_OPTIONS: Record<DateVariant, Intl.DateTimeFormatOptions | undefined> = {
  numeric: undefined,
  medium: { day: '2-digit', month: 'short', year: 'numeric' },
  long: { day: '2-digit', month: 'long', year: 'numeric' },
};

const toDate = (value: DateInput): Date => (value instanceof Date ? value : new Date(value));

/** `yyyy-mm-dd`, the value format expected by `<input type="date">`. */
export function toDateInputValue(value: DateInput = new Date()): string {
  return toDate(value).toISOString().split('T')[0];
}

export function formatDate(value: DateInput, variant: DateVariant = 'numeric'): string {
  return toDate(value).toLocaleDateString(LOCALE, DATE_OPTIONS[variant]);
}

export function formatTime(value: DateInput, { seconds = false } = {}): string {
  return toDate(value).toLocaleTimeString(LOCALE, {
    hour: '2-digit',
    minute: '2-digit',
    ...(seconds ? { second: '2-digit' as const } : {}),
    hour12: true,
  });
}

export function formatDateTime(value: DateInput = new Date()): string {
  return toDate(value).toLocaleString(LOCALE);
}

export function formatShortDateTime(value: DateInput = new Date()): string {
  return toDate(value).toLocaleString(LOCALE, { dateStyle: 'medium', timeStyle: 'short' });
}

export function formatMonthName(value: DateInput = new Date()): string {
  return toDate(value).toLocaleString(LOCALE, { month: 'long' });
}
