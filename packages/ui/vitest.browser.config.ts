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
const tapWithFinger = defineBrowserCommand<[selector: string]>(async (context, selector) => {
  const { page } = context;
  const box = await (await context.frame()).locator(selector).boundingBox();
  if (!box) throw new Error(`tapWithFinger: ${selector} is not visible`);
  const cdp = await page.context().newCDPSession(page);
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  try {
    await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  } finally {
    await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: false });
    await cdp.detach();
  }
});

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
      commands: { emulateReducedMotion, emulateMoreContrast, emulateForcedColors, tapWithFinger },
    },
  },
});
