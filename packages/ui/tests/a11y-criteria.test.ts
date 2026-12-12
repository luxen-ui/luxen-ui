// oxlint-disable-next-line typescript/triple-slash-reference -- required: test files aren't in any tsconfig include.
/// <reference path="./vitest.d.ts" />
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vite-plus/test';

interface Criteria {
  wcag: Record<string, { slug: string; title: string; level: string }>;
  rgaa: Record<string, { title: string; wcag: string[] }>;
}

const criteria = JSON.parse(
  readFileSync(fileURLToPath(new URL('../scripts/a11y-criteria.json', import.meta.url)), 'utf8'),
) as Criteria;

// WCAG 4.1.1 Parsing was removed from WCAG 2.2; RGAA 4.1.2 still refers to it.
const REMOVED_FROM_WCAG_22 = new Set(['4.1.1']);

describe('The criteria list the accessibility tables are checked against', () => {
  it('holds every WCAG 2.2 success criterion', () => {
    expect(Object.keys(criteria.wcag)).toHaveLength(86);
    expect(criteria.wcag['4.1.2']).toMatchObject({ slug: 'name-role-value', level: 'A' });
    expect(criteria.wcag['2.5.8']).toMatchObject({ slug: 'target-size-minimum', level: 'AA' });
  });

  it('holds every RGAA 4.1.2 criterion', () => {
    expect(Object.keys(criteria.rgaa)).toHaveLength(106);
    // Topic 12 (navigation) stops at 12.11: "RGAA 12.13" was once cited here.
    expect(criteria.rgaa['12.11']).toBeDefined();
    expect(criteria.rgaa['12.13']).toBeUndefined();
  });

  it('gives each success criterion a distinct Understanding page', () => {
    const slugs = Object.values(criteria.wcag).map((sc) => sc.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it('pairs each RGAA criterion with success criteria that exist', () => {
    for (const [number, { title, wcag }] of Object.entries(criteria.rgaa)) {
      expect(title, `RGAA ${number} has a title`).not.toBe('');
      expect(wcag.length, `RGAA ${number} implements a success criterion`).toBeGreaterThan(0);
      for (const sc of wcag.filter((n) => !REMOVED_FROM_WCAG_22.has(n)))
        expect(criteria.wcag[sc], `RGAA ${number} → WCAG ${sc}`).toBeDefined();
    }
  });
});
