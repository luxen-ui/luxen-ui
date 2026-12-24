/**
 * The period value of `l-period-picker`: parsing, resolution to dates,
 * comparison periods and labels. No DOM, so an app can resolve a stored value
 * without the element (`import { resolvePeriod } from 'luxen-ui/period-picker'`).
 *
 * | Selection    | Value                   |
 * | ------------ | ----------------------- |
 * | Month        | `2026-12`               |
 * | Quarter      | `2026-Q4`               |
 * | Half-year    | `2026-H2`               |
 * | Year         | `2026`                  |
 * | Rolling      | `P30D`, `P12M`          |
 * | Custom range | `2026-12-01/2026-12-17` |
 */
import { resolveTerm } from '../../shared/localize.js';
import {
  capitalize,
  compare,
  dateFormat,
  firstOfMonth,
  parseISO,
  rangeISO,
  today,
  toEpoch,
  type Day,
} from './dates.js';

/** A period of the calendar: a month, a quarter, a half-year or a year. */
export type CalendarUnit = 'month' | 'quarter' | 'half' | 'year';
/** Unit of a rolling period (`P30D`, `P6W`, `P12M`, `P1Y`). */
export type RollingUnit = 'day' | 'week' | 'month' | 'year';

export type Period =
  | { kind: CalendarUnit; year: number; index: number }
  | { kind: 'rolling'; amount: number; unit: RollingUnit }
  | { kind: 'range'; start: Day; end: Day };

/** Months in each calendar unit. */
export const UNIT_MONTHS: Record<CalendarUnit, number> = {
  month: 1,
  quarter: 3,
  half: 6,
  year: 12,
};

const ROLLING_UNITS: Record<string, RollingUnit> = { D: 'day', W: 'week', M: 'month', Y: 'year' };

/** Parse a period value; `null` when it is empty or malformed. */
export function parsePeriod(value: string | null | undefined): Period | null {
  const v = value?.trim() ?? '';
  let match: RegExpExecArray | null;
  if ((match = /^(\d{4})$/.exec(v))) return { kind: 'year', year: Number(match[1]), index: 0 };
  if ((match = /^(\d{4})-(\d{2})$/.exec(v))) {
    const index = Number(match[2]) - 1;
    return index >= 0 && index < 12 ? { kind: 'month', year: Number(match[1]), index } : null;
  }
  if ((match = /^(\d{4})-Q([1-4])$/i.exec(v))) {
    return { kind: 'quarter', year: Number(match[1]), index: Number(match[2]) - 1 };
  }
  if ((match = /^(\d{4})-H([12])$/i.exec(v))) {
    return { kind: 'half', year: Number(match[1]), index: Number(match[2]) - 1 };
  }
  // Four digits at most: past that, the first day leaves the range Temporal holds.
  if ((match = /^P(\d{1,4})([DWMY])$/i.exec(v))) {
    const amount = Number(match[1]);
    const unit = ROLLING_UNITS[match[2].toUpperCase()];
    return amount > 0 && unit ? { kind: 'rolling', amount, unit } : null;
  }
  if ((match = /^(\d{4}-\d{2}-\d{2})\/(\d{4}-\d{2}-\d{2})$/.exec(v))) {
    const a = parseISO(match[1]);
    const b = parseISO(match[2]);
    if (!a || !b) return null;
    return compare(a, b) <= 0
      ? { kind: 'range', start: a, end: b }
      : { kind: 'range', start: b, end: a };
  }
  return null;
}

/** Write a period back as its value. */
export function formatValue(period: Period): string {
  switch (period.kind) {
    case 'year':
      return String(period.year).padStart(4, '0');
    case 'month':
      return `${String(period.year).padStart(4, '0')}-${String(period.index + 1).padStart(2, '0')}`;
    case 'quarter':
      return `${String(period.year).padStart(4, '0')}-Q${period.index + 1}`;
    case 'half':
      return `${String(period.year).padStart(4, '0')}-H${period.index + 1}`;
    case 'rolling': {
      const letter = Object.keys(ROLLING_UNITS).find((k) => ROLLING_UNITS[k] === period.unit);
      return `P${period.amount}${letter}`;
    }
    case 'range':
      return rangeISO(period.start, period.end);
  }
}

/** First and last day of a calendar period, in full. */
export function calendarFrame(kind: CalendarUnit, year: number, index: number): [Day, Day] {
  const months = UNIT_MONTHS[kind];
  const start = firstOfMonth(year, index * months + 1);
  return [start, start.add({ months }).subtract({ days: 1 })];
}

export interface ResolveOptions {
  /** Earliest day of the data, ISO 8601: a period that starts before it is cut there. */
  min?: string | null;
  /**
   * Latest day of the data, ISO 8601: a period that runs past it is cut there,
   * and a rolling period counts back from it. Default: today.
   */
  max?: string | null;
  /** Today, ISO 8601. Default: the local date at the time of the call. */
  today?: string | null;
}

export interface ResolvedPeriod {
  /** First analysed day, ISO 8601. */
  start: string;
  /** Last analysed day, ISO 8601. */
  end: string;
  /** The calendar period runs past the latest day (`max`, or today): it is cut there. */
  inProgress: boolean;
}

/** The latest day a period can reach: `max`, else today. */
export function latestDay(options: ResolveOptions = {}): Day {
  return parseISO(options.max) ?? parseISO(options.today) ?? today();
}

/**
 * First day of a rolling period ending on `end`. A month back from 31 March
 * is 28 or 29 February: Temporal constrains the day to the month.
 */
function rollingStart(end: Day, amount: number, unit: RollingUnit): Day {
  return end.subtract({ [`${unit}s`]: amount }).add({ days: 1 });
}

/**
 * `resolvePeriod()` for a parsed period, in `Day`s. A period with no day
 * between `min` and the latest day is not cut: there is nothing to cut it to.
 */
export function resolveDays(
  period: Period,
  options: ResolveOptions = {},
): { start: Day; end: Day; inProgress: boolean } {
  const latest = latestDay(options);
  const min = parseISO(options.min);
  const [a, b] =
    period.kind === 'rolling'
      ? [rollingStart(latest, period.amount, period.unit), latest]
      : period.kind === 'range'
        ? [period.start, period.end]
        : calendarFrame(period.kind, period.year, period.index);
  if (compare(a, latest) > 0 || (min && compare(b, min) < 0)) {
    return { start: a, end: b, inProgress: false };
  }
  const cut = compare(b, latest) > 0;
  return {
    start: min && compare(a, min) < 0 ? min : a,
    end: cut ? latest : b,
    inProgress: cut && period.kind !== 'range',
  };
}

/**
 * The days a period value covers, cut to `min` and the latest day (`max`, or
 * today); a rolling period counts back from the latest day.
 * `null` for a malformed value.
 */
export function resolvePeriod(value: string, options: ResolveOptions = {}): ResolvedPeriod | null {
  const period = parsePeriod(value);
  if (!period) return null;
  const { start, end, inProgress } = resolveDays(period, options);
  return { start: start.toString(), end: end.toString(), inProgress };
}

/** What the comparison is against. */
export type ComparisonMode = 'previous-year' | 'previous-period';

export interface ComparisonPeriod {
  /** The period compared against, as a period value. */
  value: string;
  start: string;
  end: string;
}

/**
 * The period to compare a value against.
 *
 * - `previous-year`: the same period one year earlier.
 * - `previous-period`: the period just before, of the same length: the previous
 *   month, quarter, half-year or year, or the same number of days before a
 *   rolling period or a custom range.
 *
 * A calendar period still in progress is compared over an equal duration: the
 * first 78 days of Q4 against the first 78 days of Q3, or of Q4 last year;
 * at most the whole previous period, when it is shorter. One cut at its start by
 * `min` is compared from the same day of the previous period. A complete one is
 * compared with the whole period (`2025-Q4`).
 */
export function comparisonPeriod(
  value: string,
  mode: ComparisonMode,
  options: ResolveOptions = {},
): ComparisonPeriod | null {
  const period = parsePeriod(value);
  if (!period) return null;
  const { start, end, inProgress } = resolveDays(period, options);
  const result = (a: Day, b: Day, v = rangeISO(a, b)) => ({
    value: v,
    start: a.toString(),
    end: b.toString(),
  });

  // Days `min` cuts off the start of a calendar period.
  const skipped =
    period.kind === 'rolling' || period.kind === 'range'
      ? 0
      : calendarFrame(period.kind, period.year, period.index)[0].until(start).days;

  if (period.kind === 'rolling' || period.kind === 'range' || inProgress || skipped > 0) {
    if (mode === 'previous-year') {
      return result(start.subtract({ years: 1 }), end.subtract({ years: 1 }));
    }
    // Days in the period, both ends included.
    const days = start.until(end).days + 1;
    if (period.kind === 'rolling' || period.kind === 'range') {
      const before = start.subtract({ days: 1 });
      return result(before.subtract({ days: days - 1 }), before);
    }
    // Never past its own end: 30 days of March against the 28 of February.
    const [a, b] = calendarFrame(period.kind, ...previousIndex(period));
    const within = (day: Day) => (compare(day, b) > 0 ? b : day);
    const first = within(a.add({ days: skipped }));
    return result(first, within(first.add({ days: days - 1 })));
  }

  const [year, index] =
    mode === 'previous-year' ? [period.year - 1, period.index] : previousIndex(period);
  const [a, b] = calendarFrame(period.kind, year, index);
  return result(a, b, formatValue({ kind: period.kind, year, index }));
}

function previousIndex(period: {
  kind: CalendarUnit;
  year: number;
  index: number;
}): [number, number] {
  const perYear = 12 / UNIT_MONTHS[period.kind];
  return period.index > 0 ? [period.year, period.index - 1] : [period.year - 1, perYear - 1];
}

// --- Labels ------------------------------------------------------------------

/** `1 Oct 2026` in the language's own order. */
export function formatDay(a: Day, lang: string): string {
  return dateFormat(lang, { day: 'numeric', month: 'short', year: 'numeric' }).format(toEpoch(a));
}

/**
 * Two days as one range, the year written once when they share it: `Oct 1 –
 * Dec 17, 2026`, `1 oct. – 17 déc. 2026`.
 */
export function formatDayRange(a: Day, b: Day, lang: string): string {
  if (a.equals(b)) return formatDay(a, lang);
  return dateFormat(lang, { day: 'numeric', month: 'short', year: 'numeric' }).formatRange(
    toEpoch(a),
    toEpoch(b),
  );
}

/**
 * The name of a period value in a language: `December 2026`, `Q4 2026`,
 * `Last 30 days`, `December 1 – 17, 2026`, `Apr 6 – Jun 30, 2026`. Empty for a malformed value.
 */
export function formatPeriod(value: string | null | undefined, lang = 'en'): string {
  const period = parsePeriod(value);
  if (!period) return '';
  switch (period.kind) {
    case 'year':
      return dateFormat(lang, { year: 'numeric' }).format(toEpoch(firstOfMonth(period.year, 1)));
    case 'month':
      return capitalize(
        dateFormat(lang, { month: 'long', year: 'numeric' }).format(
          toEpoch(firstOfMonth(period.year, period.index + 1)),
        ),
        lang,
      );
    case 'quarter':
      return resolveTerm(lang, 'quarterOfYear', period.index + 1, period.year);
    case 'half':
      return resolveTerm(lang, 'halfOfYear', period.index + 1, period.year);
    case 'rolling':
      return resolveTerm(lang, 'lastDuration', period.amount, period.unit);
    case 'range': {
      // One month to name: in full, as a month value (`2–11 décembre 2026`).
      // Two: abbreviated, so the field stays short (`6 avr. – 30 juin 2026`).
      const oneMonth =
        period.start.year === period.end.year && period.start.month === period.end.month;
      const format = dateFormat(lang, {
        day: 'numeric',
        month: oneMonth ? 'long' : 'short',
        year: 'numeric',
      });
      const a = toEpoch(period.start);
      return period.start.equals(period.end)
        ? format.format(a)
        : format.formatRange(a, toEpoch(period.end));
    }
  }
}
