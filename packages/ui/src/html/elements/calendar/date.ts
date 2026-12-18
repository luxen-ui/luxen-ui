/**
 * Plain-date helpers for l-calendar, on `Temporal`. A day is an ISO
 * `YYYY-MM-DD` string and a month a `YYYY-MM` string, as in `<input
 * type="date">` and `<input type="month">`: the element keeps strings, so they
 * reflect to attributes and sort as plain text. The arithmetic runs on
 * `Temporal.PlainDate`, which has no time or time zone, so no daylight-saving
 * change can shift a day.
 */

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const ISO_MONTH = /^\d{4}-\d{2}$/;

/** The `PlainDate` of an ISO date, or `null` when it is not a real one (`2026-02-31`). */
export function plainDate(value: string | null | undefined): Temporal.PlainDate | null {
  // Temporal reads more forms (`20261217`, a time after the date): the attribute takes one.
  if (!value || !ISO_DATE.test(value)) return null;
  try {
    return Temporal.PlainDate.from(value, { overflow: 'reject' });
  } catch {
    return null;
  }
}

export function isDate(value: string | null | undefined): value is string {
  return plainDate(value) !== null;
}

export function isMonth(value: string | null | undefined): value is string {
  if (!value || !ISO_MONTH.test(value)) return false;
  try {
    Temporal.PlainYearMonth.from(value, { overflow: 'reject' });
    return true;
  } catch {
    return false;
  }
}

/** Today in the user's time zone. */
export const today = () => Temporal.Now.plainDateISO().toString();

export const addDays = (date: string, days: number) =>
  Temporal.PlainDate.from(date).add({ days }).toString();

/** Moves by whole months and keeps the day, clamped to the target month's length. */
export const addMonths = (date: string, months: number) =>
  Temporal.PlainDate.from(date).add({ months }).toString();

/** Days in a `YYYY-MM` month. */
export const daysInMonth = (month: string) => Temporal.PlainYearMonth.from(month).daysInMonth;

/** The 1st of a month, `month` counted from 1. Formatted in place of a `PlainYearMonth`, which only formats in the ISO calendar. */
export const firstOfMonth = (year: number, month: number) =>
  Temporal.PlainDate.from({ year, month, day: 1 });

/** `YYYY-MM` of a date. */
export const monthOf = (date: string) => date.slice(0, 7);

/** Day of the week, 0 for Sunday. Temporal counts 1 (Monday) to 7 (Sunday). */
export const weekday = (date: string) => Temporal.PlainDate.from(date).dayOfWeek % 7;

/** Clamps a date to the inclusive bounds, either of which may be empty. */
export function clamp(date: string, min: string, max: string): string {
  if (min && date < min) return min;
  if (max && date > max) return max;
  return date;
}

/** The `start/end` pair of a value, in order, or `null` when it is not one. */
export function parseRange(value: string): [string, string] | null {
  const [start, end, extra] = value.split('/');
  if (extra !== undefined || !isDate(start) || !isDate(end)) return null;
  return start <= end ? [start, end] : [end, start];
}

// Regions whose week starts on Sunday or Saturday, per the CLDR week data. Only
// read where `Intl.Locale` has no week info (Firefox).
const SUNDAY_FIRST = new Set(
  'AG AS BD BR BS BT BW BZ CA CO DM DO ET GT GU HK HN ID IL IN JM JP KE KH KR LA MH MM MO MT MX MZ NI NP PA PE PH PK PR PT PY SA SG SV TH TT TW UM US VE VI WS YE ZA ZW'.split(
    ' ',
  ),
);
const SATURDAY_FIRST = new Set('AE AF BH DJ DZ EG IQ IR JO KW LY OM QA SD SY'.split(' '));

interface WeekInfo {
  firstDay: number;
}
type LocaleWithWeekInfo = Intl.Locale & { getWeekInfo?: () => WeekInfo; weekInfo?: WeekInfo };

/** First day of the week for a language, 0 for Sunday. */
export function firstDayOfWeek(lang: string): number {
  try {
    const locale = new Intl.Locale(lang) as LocaleWithWeekInfo;
    // Intl numbers the days 1 (Monday) to 7 (Sunday).
    const info = locale.getWeekInfo?.() ?? locale.weekInfo;
    if (info?.firstDay) return info.firstDay % 7;
    const region = locale.maximize().region ?? '';
    if (SUNDAY_FIRST.has(region)) return 0;
    if (SATURDAY_FIRST.has(region)) return 6;
  } catch {
    // An invalid language tag falls through to Monday, the ISO 8601 default.
  }
  return 1;
}
