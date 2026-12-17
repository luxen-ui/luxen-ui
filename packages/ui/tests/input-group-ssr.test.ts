// Pulls in the ambient `declare module 'vitest'` stub (vitest is injected by the
// Vite+ runner at runtime, so its types aren't resolvable to the lint checker).
// oxlint-disable-next-line typescript/triple-slash-reference -- required: test files aren't in any tsconfig include.
/// <reference path="./vitest.d.ts" />
import { describe, expect, it } from 'vite-plus/test';

// Imported in the plain Node test environment (no DOM): a module-scope read of
// a DOM global (`HTMLInputElement.prototype`…) would break every server render
// that imports `luxen-ui/input-group`.
describe('l-input-group (Node / SSR-safe)', () => {
  it('imports without a DOM', async () => {
    expect(typeof globalThis.HTMLInputElement).toBe('undefined'); // proves we are DOM-less
    const module = await import('../src/html/elements/input-group/input-group.js');
    expect(typeof module.InputGroup).toBe('function');
  });
});
