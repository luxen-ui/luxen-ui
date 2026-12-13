// Pulls in the ambient `declare module 'vitest'` stub (vitest is injected by the
// Vite+ runner at runtime, so its types aren't resolvable to the lint checker).
// oxlint-disable-next-line typescript/triple-slash-reference -- required: test files aren't in any tsconfig include.
/// <reference path="./vitest.d.ts" />
import { describe, expect, it } from 'vite-plus/test';

// Deferred links listen on the document as soon as the module is imported. A
// page rendered on a server (Nuxt, Astro…) imports it there: the import must
// not throw.

describe('deferred links (Node / SSR-safe)', () => {
  it('imports without a DOM', async () => {
    expect(typeof globalThis.document).toBe('undefined'); // proves we are DOM-less
    await expect(import('../src/html/elements/deferred-links/index.js')).resolves.toBeDefined();
  });
});
