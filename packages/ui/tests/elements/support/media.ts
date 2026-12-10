import { cdp } from 'vite-plus/test/browser/context';

/**
 * Makes the browser report `prefers-reduced-motion: reduce` (or stop doing so),
 * as the system setting would: stylesheets and `matchMedia` both follow, which
 * stubbing `matchMedia` cannot do for CSS. Turn it off again in `afterEach`.
 */
export async function emulateReducedMotion(reduce: boolean): Promise<void> {
  await cdp().send('Emulation.setEmulatedMedia', {
    features: reduce ? [{ name: 'prefers-reduced-motion', value: 'reduce' }] : [],
  });
}
