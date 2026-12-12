// Pulls in the ambient `declare module 'vitest'` stub (vitest is injected by the
// Vite+ runner at runtime, so its types aren't resolvable to the lint checker).
// oxlint-disable-next-line typescript/triple-slash-reference -- required: test files aren't in any tsconfig include.
/// <reference path="./vitest.d.ts" />
import { describe, expect, it } from 'vite-plus/test';
// Imported in the plain Node test environment (no DOM): `l-tabs` and
// `l-segmented-control` import this module, so a module-scope DOM read here
// would break every server render that imports them.
import { supportsFocusgroup } from '../src/html/shared/controllers/focusgroup.js';

describe('focusgroup controller (Node / SSR-safe)', () => {
  it('imports without a DOM and reports no native focusgroup', () => {
    expect(typeof globalThis.HTMLElement).toBe('undefined'); // proves we are DOM-less
    expect(supportsFocusgroup).toBe(false);
  });
});
