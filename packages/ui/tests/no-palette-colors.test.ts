// Pulls in the ambient `declare module 'vitest'` stub (vitest is injected by the
// Vite+ runner at runtime, so its types aren't resolvable to the lint checker).
// oxlint-disable-next-line typescript/triple-slash-reference -- required: test files aren't in any tsconfig include.
/// <reference path="./vitest.d.ts" />
import { relative } from 'node:path';
import { describe, expect, it } from 'vite-plus/test';
import { SRC, loadSources } from './helpers/source-files.js';

/*
 * A palette step (`--l-palette-gray-300`) says a value, not what it is for: a
 * theme that changes `--l-color-border` leaves an element that reads it behind.
 * Elements read a semantic color (`--l-color-*`) or a component token instead.
 */
const offenders = loadSources()
  .filter(({ code }) => code.includes('--l-palette-'))
  .map(({ path }) => relative(SRC, path));

describe('Element styles never read a palette color', () => {
  it('has no file referencing one', () => {
    expect(offenders).toEqual([]);
  });
});
