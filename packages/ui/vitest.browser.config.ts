import { defineConfig } from 'vite-plus';
import { defineBrowserCommand, playwright } from 'vite-plus/test/browser-playwright';
import { designTokens } from './tests/build-design-tokens';

// Makes the page report `prefers-reduced-motion: reduce` (or stop doing so), as
// the system setting would: stylesheets and `matchMedia` both follow. Playwright's
// `emulateMedia` works in every engine, unlike the Chromium-only `cdp()`. Called
// from the tests through `tests/elements/support/media.ts`.
const emulateReducedMotion = defineBrowserCommand<[reduce: boolean]>(async ({ page }, reduce) => {
  await page.emulateMedia({ reducedMotion: reduce ? 'reduce' : null });
});

// Same for `prefers-contrast: more`, the system's "increase contrast" setting.
const emulateMoreContrast = defineBrowserCommand<[more: boolean]>(async ({ page }, more) => {
  await page.emulateMedia({ contrast: more ? 'more' : null });
});

// Applies the print styles (`@media print`).
const emulatePrint = defineBrowserCommand<[print: boolean]>(async ({ page }, print) => {
  await page.emulateMedia({ media: print ? 'print' : null });
});

// Same for `forced-colors: active`, Windows' contrast themes.
const emulateForcedColors = defineBrowserCommand<[active: boolean]>(async ({ page }, active) => {
  await page.emulateMedia({ forcedColors: active ? 'active' : null });
});

// Taps the element that matches `selector` with a finger: a trusted touch, so
// the browser fires the Pointer Events (`pointerover`, `pointerdown`…), the
// touch events and the click a real tap fires. Playwright's `tap()` needs a
// context created with `hasTouch`, so this drives Chromium's DevTools protocol
// instead: Chromium only. `boundingBox()` is in the top page's coordinates,
// which CDP input expects, iframe offset included.
//
// A CDP input call resolves only once the page has handled the event, and
// nothing bounds the wait: on a loaded CI runner a stuck call would otherwise
// run into the test timeout with no clue which step hung. So the tap's steps
// share one deadline, and each cleanup step gets its own short one (a shared
// one would let a stuck step starve the next): at most 8 s in all, well under
// the 15 s test timeout, and a failure names its step.
const TAP_BUDGET = 5_000;
const CLEANUP_STEP_BUDGET = 1_000;

interface Deadline {
  at: number;
  budget: number;
}

const deadlineIn = (budget: number): Deadline => ({ at: Date.now() + budget, budget });

/** Waits for `call` until `deadline`; a timeout or a rejection names `step`. */
async function bounded<T>(step: string, deadline: Deadline, call: Promise<T>): Promise<T> {
  const named = call.catch((error: unknown) => {
    const reason = error instanceof Error ? error.message : String(error);
    throw new Error(`touchWithFinger: ${step} failed: ${reason}`);
  });
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(
      () =>
        reject(
          new Error(
            `touchWithFinger: ${step} got no answer within the ${deadline.budget} ms budget`,
          ),
        ),
      Math.max(0, deadline.at - Date.now()),
    );
  });
  try {
    return await Promise.race([named, timeout]);
  } finally {
    clearTimeout(timer);
  }
}

// Rests a finger on the element that matches `selector` for `holdMs`, then
// lifts it, as for a long press. With `moveBy` or `moveDownBy`, the finger first
// slides that many CSS pixels to the right or down, as when a press turns into a
// drag or a scroll.
// Chromium only, like `tapWithFinger`.
const pressWithFinger = defineBrowserCommand<
  [selector: string, options: { holdMs: number; moveBy?: number; moveDownBy?: number }]
>(async (context, selector, { holdMs, moveBy = 0, moveDownBy = 0 }) => {
  const { page } = context;
  const tap = deadlineIn(TAP_BUDGET + holdMs);
  const box = await bounded(
    `locating ${selector}`,
    tap,
    (await context.frame()).locator(selector).boundingBox({ timeout: TAP_BUDGET }),
  );
  if (!box) throw new Error(`touchWithFinger: ${selector} is not visible`);
  const cdp = await bounded('opening a CDP session', tap, page.context().newCDPSession(page));
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;

  // Set before touchStart is sent, not once it is answered: a touchStart that
  // timed out may still land, and the finger must then be lifted.
  let fingerDown = false;
  let tapFailed = false;
  let tapError: unknown;
  try {
    await bounded(
      'enabling touch emulation',
      tap,
      cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 }),
    );
    fingerDown = true;
    await bounded(
      'touchStart',
      tap,
      cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }),
    );
    if (moveBy || moveDownBy) {
      await bounded(
        'touchMove',
        tap,
        cdp.send('Input.dispatchTouchEvent', {
          type: 'touchMove',
          touchPoints: [{ x: x + moveBy, y: y + moveDownBy }],
        }),
      );
    }
    if (holdMs) await new Promise((resolve) => setTimeout(resolve, holdMs));
    await bounded(
      'touchEnd',
      tap,
      cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }),
    );
    fingerDown = false;
  } catch (error) {
    tapFailed = true;
    tapError = error;
  }

  // Every cleanup step runs, even when an earlier one fails, so no touch, no
  // emulation and no session leak into the next test.
  const cleanupErrors: unknown[] = [];
  const cleanUp = async (step: string, call: () => Promise<unknown>) => {
    try {
      await bounded(step, deadlineIn(CLEANUP_STEP_BUDGET), call());
    } catch (error) {
      cleanupErrors.push(error);
    }
  };
  if (fingerDown) {
    await cleanUp('touchCancel', () =>
      cdp.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] }),
    );
  }
  await cleanUp('disabling touch emulation', () =>
    cdp.send('Emulation.setTouchEmulationEnabled', { enabled: false }),
  );
  await cleanUp('detaching the CDP session', () => cdp.detach());

  // The tap's error names the step that hung: a cleanup error thrown instead
  // would hide it, so after a failed tap the cleanup errors go to the log.
  if (tapFailed) {
    for (const error of cleanupErrors) console.warn(error);
    throw tapError;
  }
  if (cleanupErrors.length > 0) throw cleanupErrors[0];
});

const tapWithFinger = defineBrowserCommand<[selector: string]>((context, selector) =>
  pressWithFinger(context, selector, { holdMs: 0 }),
);

// Custom-element component tests in a real browser. Required for ARIA set via
// ElementInternals, getByRole, :state(), showModal/popover, etc. — none of which
// work under jsdom/happy-dom. Run with: vp test run --config vitest.browser.config.ts
export default defineConfig({
  // Serve test fixture assets (e.g. /emoji.json) from a directory scoped to this
  // config only — never from the package root's public/ which would leak into
  // the CSS/CDN build outputs.
  publicDir: 'tests/fixtures/public',
  // Keeps the design-token CSS the light-DOM skins import built and watched — see
  // the plugin for why a direct `vitest run` would otherwise read a stale build.
  plugins: [designTokens()],
  test: {
    include: ['tests/elements/**/*.test.ts'],
    browser: {
      enabled: true,
      provider: playwright(),
      headless: true,
      // Every engine a consumer's users run: Blink, Gecko and WebKit. Playwright's
      // WebKit shares Safari's engine but is not Safari. To run one engine only:
      // `vp test run --config vitest.browser.config.ts --browser=firefox`.
      instances: [{ browser: 'chromium' }, { browser: 'firefox' }, { browser: 'webkit' }],
      commands: {
        emulateReducedMotion,
        emulateMoreContrast,
        emulateForcedColors,
        emulatePrint,
        tapWithFinger,
        pressWithFinger,
      },
    },
  },
});
