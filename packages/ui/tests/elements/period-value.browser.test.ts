import { describe, expect, it } from 'vite-plus/test';
// The period value of l-period-picker, without the element: an app resolves a
// stored value with these functions. They compute with Temporal, which Node 24
// (CI) lacks, so they run here in the browser rather than in the Node runner.
import {
  comparisonPeriod,
  formatPeriod,
  parsePeriod,
  resolvePeriod,
} from '../../src/html/elements/period-picker/period.js';
import '../../src/html/translations/fr.js';

const max = '2026-12-17';

describe('Period values', () => {
  it('reads every kind of value and rejects the rest', () => {
    expect(parsePeriod('2026-12')).toEqual({ kind: 'month', year: 2026, index: 11 });
    expect(parsePeriod('2026-Q4')).toEqual({ kind: 'quarter', year: 2026, index: 3 });
    expect(parsePeriod('2026-H2')).toEqual({ kind: 'half', year: 2026, index: 1 });
    expect(parsePeriod('2026')).toEqual({ kind: 'year', year: 2026, index: 0 });
    expect(parsePeriod('P30D')).toEqual({ kind: 'rolling', amount: 30, unit: 'day' });
    expect(parsePeriod('P12M')).toEqual({ kind: 'rolling', amount: 12, unit: 'month' });
    expect(parsePeriod('2026-12-01/2026-12-17')?.kind).toBe('range');
    for (const bad of ['', '2026-13', '2026-Q5', '2026-H3', 'P0D', '2026-02-30/2026-03-01']) {
      expect(parsePeriod(bad)).toBeNull();
    }
  });

  it('puts a reversed range back in order', () => {
    expect(resolvePeriod('2026-12-17/2026-12-01')).toEqual({
      start: '2026-12-01',
      end: '2026-12-17',
      inProgress: false,
    });
  });
});

describe('Resolving a value to days', () => {
  it('covers a whole month, quarter, half-year or year', () => {
    expect(resolvePeriod('2026-02', { max })).toMatchObject({
      start: '2026-02-01',
      end: '2026-02-28',
    });
    expect(resolvePeriod('2024-02', { max })).toMatchObject({ end: '2024-02-29' });
    expect(resolvePeriod('2026-Q3', { max })).toMatchObject({
      start: '2026-07-01',
      end: '2026-09-30',
    });
    expect(resolvePeriod('2026-H1', { max })).toMatchObject({
      start: '2026-01-01',
      end: '2026-06-30',
    });
    expect(resolvePeriod('2025', { max })).toEqual({
      start: '2025-01-01',
      end: '2025-12-31',
      inProgress: false,
    });
  });

  it('cuts a period still in progress at the latest day', () => {
    expect(resolvePeriod('2026-Q4', { max })).toEqual({
      start: '2026-10-01',
      end: '2026-12-17',
      inProgress: true,
    });
  });

  it('counts a rolling period back from the latest day', () => {
    expect(resolvePeriod('P30D', { max })).toMatchObject({ start: '2026-11-18', end: max });
    expect(resolvePeriod('P12M', { max })).toMatchObject({ start: '2025-12-18', end: max });
  });

  it('never starts before min', () => {
    expect(resolvePeriod('2026', { min: '2026-03-15', max })).toMatchObject({
      start: '2026-03-15',
    });
  });
});

describe('Comparison periods', () => {
  it('compares a complete period with the whole previous one', () => {
    expect(comparisonPeriod('2026-Q3', 'previous-period', { max })).toEqual({
      value: '2026-Q2',
      start: '2026-04-01',
      end: '2026-06-30',
    });
    expect(comparisonPeriod('2026-Q1', 'previous-period', { max })?.value).toBe('2025-Q4');
    expect(comparisonPeriod('2026-03', 'previous-year', { max })?.value).toBe('2025-03');
  });

  it('compares a period in progress over an equal duration', () => {
    // 1 Oct → 17 Dec is 78 days.
    expect(comparisonPeriod('2026-Q4', 'previous-period', { max })).toEqual({
      value: '2026-07-01/2026-09-16',
      start: '2026-07-01',
      end: '2026-09-16',
    });
    expect(comparisonPeriod('2026-Q4', 'previous-year', { max })).toMatchObject({
      start: '2025-10-01',
      end: '2025-12-17',
    });
  });

  it('keeps the previous period within its own days when it is shorter', () => {
    // 30 days of March against February's 28: never into March itself.
    expect(comparisonPeriod('2026-03', 'previous-period', { max: '2026-03-30' })).toMatchObject({
      start: '2026-02-01',
      end: '2026-02-28',
    });
  });

  it('compares a rolling period or a range with the days just before', () => {
    expect(comparisonPeriod('P30D', 'previous-period', { max })).toMatchObject({
      start: '2026-10-19',
      end: '2026-11-17',
    });
    expect(comparisonPeriod('2026-12-01/2026-12-10', 'previous-period')).toMatchObject({
      start: '2026-11-21',
      end: '2026-11-30',
    });
  });
});

describe('Labels', () => {
  it('names each kind of value in the language', () => {
    expect(formatPeriod('2026-12', 'en')).toBe('December 2026');
    expect(formatPeriod('2026-12', 'fr')).toBe('Décembre 2026');
    expect(formatPeriod('2026-Q4', 'en')).toBe('Q4 2026');
    expect(formatPeriod('2026-Q4', 'fr')).toBe('T4 2026');
    expect(formatPeriod('2026-H2', 'fr')).toBe('S2 2026');
    expect(formatPeriod('P30D', 'en')).toBe('Last 30 days');
    expect(formatPeriod('P12M', 'fr')).toBe('12 derniers mois');
  });

  it('writes the month of a range in full when it is the only one', () => {
    expect(formatPeriod('2026-12-02/2026-12-11', 'fr')).toBe('2–11 décembre 2026');
    expect(formatPeriod('2026-12-02/2026-12-11', 'en')).toBe('December 2 – 11, 2026');
    expect(formatPeriod('2026-12-11/2026-12-11', 'fr')).toBe('11 décembre 2026');
  });

  it('abbreviates the months of a range that names two, the year once when shared', () => {
    expect(formatPeriod('2026-04-06/2026-06-30', 'fr')).toBe('6 avr. – 30 juin 2026');
    expect(formatPeriod('2026-04-06/2026-06-30', 'en')).toBe('Apr 6 – Jun 30, 2026');
    expect(formatPeriod('2025-12-15/2026-01-10', 'fr')).toBe('15 déc. 2025 – 10 janv. 2026');
  });
});
