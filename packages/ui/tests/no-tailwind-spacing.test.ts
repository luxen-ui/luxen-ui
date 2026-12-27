// Pulls in the ambient `declare module 'vitest'` stub (vitest is injected by the
// Vite+ runner at runtime, so its types aren't resolvable to the lint checker).
// oxlint-disable-next-line typescript/triple-slash-reference -- required: test files aren't in any tsconfig include.
/// <reference path="./vitest.d.ts" />
import { relative } from 'node:path';
import { describe, expect, it } from 'vite-plus/test';
import { SRC, loadSources } from './helpers/source-files.js';

/*
 * `--spacing` belongs to Tailwind's base layer, not to Luxen. A stylesheet that
 * reads it resolves correctly inside a Tailwind project and silently collapses
 * everywhere else: the `calc()` is invalid at computed-value time, so the
 * declaration is dropped and `gap`/`padding` fall back to zero.
 *
 * That is not cosmetic. It first surfaced as a real axe `target-size` failure on
 * `.l-radio-group`, whose stacked radio boxes ended up close enough to breach
 * WCAG 2.5.8 once their gap vanished — in the a11y suite's iframe, which loads
 * no Tailwind. Every other element carrying the same reference was collapsing
 * too, with nothing to raise a hand.
 *
 * Use the `--l-spacing-*` tokens instead: they ship with `luxen-ui/css/tokens`,
 * a required dependency of every element, and hold the same values.
 *
 * No element exposes a `--spacing` of its own either: it would change what
 * Tailwind's `mt-4` computes on that element. `check-metadata.mjs` refuses it.
 *
 * Comments are stripped before matching (see `helpers/source-files.ts`). The
 * rule is worth explaining where it bites, and an explanation has to name the
 * pattern it forbids — `radio-group` spells out why its gap avoids `--spacing`,
 * and that prose alone was enough to trip a raw substring search.
 */

const files = loadSources();

const offenders = files
  .filter(({ code }) => code.includes('var(--spacing)'))
  .map(({ path }) => relative(SRC, path));

describe("Element styles never read Tailwind's --spacing", () => {
  it('has no file referencing it', () => {
    expect(offenders).toEqual([]);
  });
});
