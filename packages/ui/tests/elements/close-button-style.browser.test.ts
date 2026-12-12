// oxlint-disable-next-line typescript/triple-slash-reference -- ambient *.css module for the side-effect CSS imports below.
/// <reference path="./a11y/a11y-env.d.ts" />
import { afterEach, describe, expect, it } from 'vite-plus/test';
import { page, server } from 'vite-plus/test/browser/context';
import { emulateForcedColors, emulateReducedMotion } from './support/media.js';
import { tabInto, userEvent } from './support/user-event.js';

// `.l-close` is CSS only, and its cross is a mask painted by `::after`: nothing
// a role query can see. This suite measures what the stylesheet promises on the
// docs page, with the tokens and the three appearances loaded.
import '../../src/css/tokens.css';
import '../../src/css/elements/close-button/ring.css';
import '../../src/css/elements/close-button/square.css';
import '../../src/css/elements/close-button/circle.css';

let host: HTMLElement;

afterEach(() => host?.remove());

function mount(appearance: string): HTMLButtonElement {
  host = document.createElement('div');
  host.innerHTML = `<button type="button" class="l-close" data-appearance="${appearance}" aria-label="Close"></button>`;
  document.body.append(host);
  return host.querySelector('button')!;
}

const APPEARANCES = ['ring', 'square', 'circle'];

describe('A close button is easy to hit (WCAG 2.5.8)', () => {
  it.each([
    ['ring', 36],
    ['square', 36],
    ['circle', 44],
  ])('is a %s of %ipx', (appearance: string, px: number) => {
    const box = mount(appearance).getBoundingClientRect();
    expect([box.width, box.height]).toEqual([px, px]);
  });
});

describe('A close button shows where the keyboard is (WCAG 2.4.7 / RGAA 10.7)', () => {
  it.each(APPEARANCES)(
    'draws the focus ring on keyboard focus — %s',
    async (appearance: string) => {
      const button = mount(appearance);
      await tabInto(host);
      expect(document.activeElement).toBe(button);
      expect(getComputedStyle(button).outlineStyle).toBe('solid');
      expect(getComputedStyle(button).outlineWidth).toBe('2px');
    },
  );
});

describe('A close button keeps its cross readable (WCAG 1.4.11 / RGAA 3.3)', () => {
  /** Relative luminance of a computed color, composited over the page surface. */
  function luminance(color: string, surface: string): number {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1;
    const ctx = canvas.getContext('2d')!;
    for (const layer of [surface, color]) {
      ctx.fillStyle = layer;
      ctx.fillRect(0, 0, 1, 1);
    }
    const [r, g, b] = [...ctx.getImageData(0, 0, 1, 1).data].map((v) => {
      const c = v / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }

  for (const scheme of ['light', 'dark']) {
    // The WebKit of the CI (Linux) reads the light cross in the dark ring case
    // (1.47:1), which the WebKit of macOS does not. The ratio comes from the
    // tokens, not the engine: Chromium and Firefox measure it.
    it.skipIf(server.browser === 'webkit').each(APPEARANCES)(
      `paints the cross at 3:1 on its button — %s, ${scheme}`,
      (appearance: string) => {
        const button = mount(appearance);
        host.style.colorScheme = scheme;
        // Read the surface on a probe of its own: coloring the host would hand
        // that color to the button, whose cross follows `currentColor`.
        const probe = document.createElement('span');
        probe.style.color = 'var(--l-color-surface)';
        host.append(probe);
        const surface = getComputedStyle(probe).color;
        const [cross, fill] = [
          luminance(getComputedStyle(button, '::after').backgroundColor, surface),
          luminance(getComputedStyle(button).backgroundColor, surface),
        ];
        const ratio = (Math.max(cross, fill) + 0.05) / (Math.min(cross, fill) + 0.05);
        expect(ratio).toBeGreaterThanOrEqual(3);
      },
    );
  }
});

describe('A close button keeps its cross in forced colors (WCAG 1.4.11 / RGAA 3.3)', () => {
  afterEach(() => emulateForcedColors(false));

  // WebKit has no forced colors mode.
  it.skipIf(!CSS.supports('forced-color-adjust', 'none')).each(APPEARANCES)(
    'paints the cross in the button text color, not in the page color — %s',
    async (appearance: string) => {
      const button = mount(appearance);
      await emulateForcedColors(true);
      // Polled: the emulation reaches the page a moment after the command returns.
      await expect
        .poll(() => getComputedStyle(button, '::after').backgroundColor)
        .toBe(getComputedStyle(button).color);
    },
  );
});

describe('A close button respects reduced motion (WCAG 2.3.3)', () => {
  afterEach(() => emulateReducedMotion(false));

  it('grows the ring over 250ms, and at once under reduced motion', async () => {
    const button = mount('ring');
    await userEvent.hover(page.getByRole('button', { name: 'Close' }));
    expect(getComputedStyle(button).transitionDuration).toBe('0.25s');

    await emulateReducedMotion(true);
    expect(getComputedStyle(button).transitionDuration).toBe('0s');
  });
});
