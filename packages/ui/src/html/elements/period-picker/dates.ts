/**
 * Calendar days for the period picker. A day is a `Temporal.PlainDate`: a
 * date with no time and no time zone, so `2026-12-17` is the same day on
 * either side of the world. Days cross the public API as ISO 8601 strings.
 */

/** A calendar day. */
export type Day = Temporal.PlainDate;

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;

/** Parse `YYYY-MM-DD`; `null` when malformed or not a real day (`2026-02-30`). */
export function parseISO(value: string | null | undefined): Day | null {
  const v = value?.trim() ?? '';
  if (!ISO_DAY.test(v)) return null;
  try {
    return Temporal.PlainDate.from(v, { overflow: 'reject' });
  } catch {
    return null;
  }
}

/** Today in the browser's time zone. */
export function today(): Day {
  return Temporal.Now.plainDateISO();
}

/** The first day of a month (`month` 1-based). */
export function firstOfMonth(year: number, month: number): Day {
  return Temporal.PlainDate.from({ year, month, day: 1 });
}

export const compare = (a: Day, b: Day): number => Temporal.PlainDate.compare(a, b);

/** A range of days as ISO 8601: `2026-12-01/2026-12-17`. */
export const rangeISO = (a: Day, b: Day): string => `${a.toString()}/${b.toString()}`;

/**
 * The day as a UTC-midnight timestamp, for `Intl.DateTimeFormat` in
 * `timeZone: 'UTC'` (`dateFormat`), so it formats as itself in any time zone.
 */
export function toEpoch(a: Day): number {
  return a.toZonedDateTime('UTC').epochMilliseconds;
}

/**
 * `Intl.DateTimeFormat` in UTC, to format `toEpoch()` timestamps. Gregorian
 * whatever the language: a period value is a Gregorian month, quarter or year,
 * and a Persian or Islamic month covers other days.
 */
export function dateFormat(lang: string, options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  const format = { ...options, calendar: 'gregory', timeZone: 'UTC' };
  try {
    return new Intl.DateTimeFormat(lang, format);
  } catch {
    return new Intl.DateTimeFormat('en', format);
  }
}

/**
 * The language, asking for the Gregorian calendar where its own is another
 * (`fa` → `fa-u-ca-gregory`), for the calendar inside the picker.
 */
export function gregorianLang(lang: string): string {
  try {
    if (new Intl.DateTimeFormat(lang).resolvedOptions().calendar === 'gregory') return lang;
    return new Intl.Locale(lang, { calendar: 'gregory' }).toString();
  } catch {
    return lang;
  }
}

/** Upper-case the first letter, the way month names start a label (`décembre` → `Décembre`). */
export function capitalize(text: string, lang: string): string {
  return text.charAt(0).toLocaleUpperCase(lang) + text.slice(1);
}
