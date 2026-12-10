import { commands } from 'vite-plus/test/browser/context';

declare module 'vitest/browser' {
  interface BrowserCommands {
    /** Defined in `vitest.browser.config.ts`. */
    emulateReducedMotion: (reduce: boolean) => Promise<void>;
  }
}

/**
 * Makes the browser report `prefers-reduced-motion: reduce` (or stop doing so),
 * as the system setting would: stylesheets and `matchMedia` both follow, which
 * stubbing `matchMedia` cannot do for CSS. Works in every engine. Turn it off
 * again in `afterEach`.
 *
 * Call it while the element under test is in the page: WebKit does not
 * re-evaluate a shadow root's media queries when the preference changes while
 * no shadow root using them is connected, and roots attached later keep the
 * stale result.
 */
export async function emulateReducedMotion(reduce: boolean): Promise<void> {
  await commands.emulateReducedMotion(reduce);
}
