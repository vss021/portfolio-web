const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" });
const dateTimeFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });
const relativeFormat = new Intl.RelativeTimeFormat(undefined, { numeric: "auto" });

const toDate = (value: string | Date | undefined | null): Date | undefined =>
  value ? (value instanceof Date ? value : new Date(value)) : undefined;

export const formatDate = (value: string | Date | undefined | null): string => {
  const date = toDate(value);
  return date ? dateFormat.format(date) : "—";
};

export const formatDateTime = (value: string | Date | undefined | null): string => {
  const date = toDate(value);
  return date ? dateTimeFormat.format(date) : "—";
};

const UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ["year", 365 * 24 * 3600],
  ["month", 30 * 24 * 3600],
  ["week", 7 * 24 * 3600],
  ["day", 24 * 3600],
  ["hour", 3600],
  ["minute", 60],
];

/** "3 days ago", "in 2 hours". */
export const formatRelative = (value: string | Date | undefined | null): string => {
  const date = toDate(value);
  if (!date) return "—";
  const seconds = Math.round((date.getTime() - Date.now()) / 1000);
  for (const [unit, size] of UNITS) {
    if (Math.abs(seconds) >= size) return relativeFormat.format(Math.round(seconds / size), unit);
  }
  return "just now";
};

/** Value for <input type="datetime-local"> in the user's timezone. */
export const toDateTimeLocal = (value: string | Date | undefined | null): string => {
  const date = toDate(value);
  if (!date) return "";
  const offset = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
};

export const userTimezone = (): string => Intl.DateTimeFormat().resolvedOptions().timeZone;
