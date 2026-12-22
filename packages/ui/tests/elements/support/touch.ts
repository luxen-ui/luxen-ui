import { commands, server } from 'vite-plus/test/browser/context';

declare module 'vitest/browser' {
  interface BrowserCommands {
    /** Defined in `vitest.browser.config.ts`. */
    tapWithFinger: (selector: string) => Promise<void>;
    /** Defined in `vitest.browser.config.ts`. */
    pressWithFinger: (
      selector: string,
      options: { holdMs: number; moveBy?: number; moveDownBy?: number },
    ) => Promise<void>;
  }
}

/** `tapWithFinger` drives Chromium's DevTools protocol: Chromium only. */
export const canTapWithFinger = server.browser === 'chromium';

/**
 * Taps the element that matches `selector` with a finger, as a person on a
 * touch screen would: the browser fires the same Pointer Events, touch events
 * and click as for a real tap. Chromium only — guard the test with
 * `canTapWithFinger`.
 */
export async function tapWithFinger(selector: string): Promise<void> {
  await commands.tapWithFinger(selector);
}

/**
 * Rests a finger on the element that matches `selector` for `holdMs`, then
 * lifts it: a long press. With `moveBy` or `moveDownBy`, the finger first slides
 * that many CSS pixels to the right or down. Chromium only — guard the test with `canTapWithFinger`.
 */
export async function pressWithFinger(
  selector: string,
  options: { holdMs: number; moveBy?: number; moveDownBy?: number },
): Promise<void> {
  await commands.pressWithFinger(selector, options);
}
