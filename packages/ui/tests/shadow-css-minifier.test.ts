// Pulls in the ambient `declare module 'vitest'` stub (vitest is injected by the
// Vite+ runner at runtime, so its types aren't resolvable to the lint checker).
// oxlint-disable-next-line typescript/triple-slash-reference -- required: test files aren't in any tsconfig include.
/// <reference path="./vitest.d.ts" />
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vite-plus/test';
import { SRC, loadSources } from './helpers/source-files.js';

/*
 * The npm package ships the shadow stylesheets as they are, and the production
 * build of an app minifies them for its own target. For Vite's default one, the
 * minifier rewrites two things that then stop working in a shadow root:
 *
 * - `.part:dir(rtl)` becomes a list of `:lang()`, which a page with only
 *   `dir="rtl"` does not match. Write `:host(:dir(rtl)) .part`, left alone.
 * - `light-dark()` becomes variables set by the page's own stylesheet. Write the
 *   declaration in a Lit `css` template, which no minifier touches.
 */

/** `:host(…)`, whose argument may hold one more level of parentheses. */
const HOST = /:host\((?:[^()]|\([^()]*\))*\)/g;

const rewritten = (code: string) => /:dir\(|light-dark\(/.test(code.replace(HOST, ':host'));

const stylesheets = loadSources().filter(
  ({ path }) =>
    path.endsWith('.shadow.css') ||
    (path.startsWith(join(SRC, 'shared/styles')) && path.endsWith('.css')),
);

describe('A shadow stylesheet survives the minifier of an app', () => {
  it('has no .part:dir() nor light-dark()', () => {
    const offenders = stylesheets.filter(({ code }) => rewritten(code));
    expect(offenders.map(({ path }) => relative(SRC, path))).toEqual([]);
  });

  it.each([
    ['.icon:dir(rtl) {}', true],
    [":host([placement='end']) dialog:dir(rtl) {}", true],
    ['.base { color: light-dark(white, black); }', true],
    [':host(:dir(rtl)) .icon {}', false],
    [":host([placement='end']:dir(rtl)) dialog {}", false],
  ])('tells %s', (code: string, expected: boolean) => {
    expect(rewritten(code)).toBe(expected);
  });
});
