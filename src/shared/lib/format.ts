interface DateDisplay {
  timeZone?: string | undefined;
  hourCycle?: "auto" | "h12" | "h24" | undefined;
}

let display: DateDisplay = {};

const build = ({ timeZone, hourCycle }: DateDisplay) => {
  const base: Intl.DateTimeFormatOptions = {
    timeZone,
    ...(hourCycle === "h12" && { hourCycle: "h12" }),
    ...(hourCycle === "h24" && { hourCycle: "h23" }),
  };
  return {
    date: new Intl.DateTimeFormat(undefined, { ...base, dateStyle: "medium" }),
    dateTime: new Intl.DateTimeFormat(undefined, { ...base, dateStyle: "medium", timeStyle: "short" }),
  };
};

let formats = build(display);
const relativeFormat = new Intl.RelativeTimeFormat(undefined, { numeric: "auto" });

/**
 * Display time zone and 12/24-hour clock for every formatted date (from the
 * user's profile and panel preferences). Invalid zones fall back to the device.
 */
export const configureDateDisplay = (next: DateDisplay): void => {
  if (next.timeZone === display.timeZone && next.hourCycle === display.hourCycle) return;
  try {
    formats = build(next);
    display = next;
  } catch {
    formats = build({ hourCycle: next.hourCycle });
    display = { hourCycle: next.hourCycle };
  }
};

const toDate = (value: string | Date | undefined | null): Date | undefined =>
  value ? (value instanceof Date ? value : new Date(value)) : undefined;

export const formatDate = (value: string | Date | undefined | null): string => {
  const date = toDate(value);
  return date ? formats.date.format(date) : "—";
};

export const formatDateTime = (value: string | Date | undefined | null): string => {
  const date = toDate(value);
  return date ? formats.dateTime.format(date) : "—";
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

/** Every IANA zone the browser knows (falls back to the device zone on old browsers). */
export const supportedTimeZones = (): string[] => {
  try {
    return Intl.supportedValuesOf("timeZone");
  } catch {
    return [userTimezone()];
  }
};

const numberFormat = new Intl.NumberFormat();

/** "1,234", with the separators of the browser's language. */
export const formatNumber = (n: number): string => numberFormat.format(n);

/** "1 project" / "1,200 projects". */
export const plural = (n: number, one: string, many = `${one}s`) =>
  `${formatNumber(n)} ${n === 1 ? one : many}`;
