// oxlint-disable-next-line typescript/triple-slash-reference -- ambient *.css module for the side-effect CSS imports below.
/// <reference path="./a11y/a11y-env.d.ts" />
import { afterEach, describe, expect, it } from 'vite-plus/test';
import { emulateForcedColors } from './support/media.js';

// `.l-button` is CSS only. This suite measures what the stylesheet promises on
// the docs page: sizes, contrast and the edge kept for forced colors. Component
// suites load no CSS, so the tokens and the skin are imported here.
import '../../src/css/tokens.css';
import '../../src/css/elements/button.css';

// --- color plumbing: composite down to the page surface, then measure -------
const canvas = document.createElement('canvas');
canvas.width = canvas.height = 1;
const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
type Rgba = [number, number, number, number];

/** Any CSS color (oklch, color-mix, light-dark…) as sRGB + alpha. */
function parse(color: string): Rgba {
  ctx.fillStyle = '#000';
  ctx.fillStyle = color;
  ctx.clearRect(0, 0, 1, 1);
  ctx.fillRect(0, 0, 1, 1);
  const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
  return [r, g, b, a / 255];
}

const over = (fg: Rgba, bg: Rgba): Rgba => [
  fg[0] * fg[3] + bg[0] * (1 - fg[3]),
  fg[1] * fg[3] + bg[1] * (1 - fg[3]),
  fg[2] * fg[3] + bg[2] * (1 - fg[3]),
  1,
];

function luminance([r, g, b]: Rgba): number {
  const [x, y, z] = [r, g, b].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * x + 0.7152 * y + 0.0722 * z;
}

function contrast(a: Rgba, b: Rgba): number {
  const [x, y] = [luminance(a), luminance(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

const SCHEMES = ['light', 'dark'] as const;
type Scheme = (typeof SCHEMES)[number];

let host: HTMLElement;

afterEach(() => host?.remove());

/** Mounts in a pane of the given scheme, so `light-dark()` resolves per pane. */
function mount(html: string, scheme: Scheme = 'light'): HTMLElement {
  host = document.createElement('div');
  host.style.colorScheme = scheme;
  host.innerHTML = html;
  document.body.append(host);
  return host;
}

/** A token as a color, resolved in the mounted pane. */
function token(name: string): Rgba {
  const probe = document.createElement('i');
  probe.style.color = `var(${name})`;
  host.append(probe);
  const color = parse(getComputedStyle(probe).color);
  probe.remove();
  return color;
}

/** Text against its own fill, both composited over the page surface. */
function textContrast(el: Element): number {
  const cs = getComputedStyle(el);
  const fill = over(parse(cs.backgroundColor), token('--l-color-surface'));
  return contrast(over(parse(cs.color), fill), fill);
}
const VARIANTS = ['', 'primary', 'destructive'];

describe('A button keeps a comfortable target (WCAG 2.5.8)', () => {
  it.each([
    ['sm', 32],
    ['', 36],
    ['lg', 40],
    ['xl', 44],
  ])('is %s → %ipx tall, and as wide when it holds only an icon', (size: string, px: number) => {
    mount(
      `<button class="l-button" data-icon-only data-size="${size}" aria-label="Add">+</button>`,
    );
    const box = host.querySelector('button')!.getBoundingClientRect();
    expect([box.width, box.height]).toEqual([px, px]);
  });
});

describe('A button stays readable (WCAG 1.4.3 / RGAA 3.2)', () => {
  for (const scheme of SCHEMES) {
    it.each(VARIANTS)(
      `keeps its label at 4.5:1 on its fill — "%s", ${scheme}`,
      (variant: string) => {
        mount(`<button class="l-button" data-variant="${variant}">Save</button>`, scheme);
        expect(textContrast(host.querySelector('button')!)).toBeGreaterThanOrEqual(4.5);
      },
    );

    it(`draws a focus ring at 3:1 against the page — ${scheme} (WCAG 1.4.11 / RGAA 3.3)`, () => {
      mount('', scheme);
      expect(
        contrast(token('--l-focus-ring-color'), token('--l-color-surface')),
      ).toBeGreaterThanOrEqual(3);
    });
  }
});

describe('A button that cannot be used looks it', () => {
  it.each(['disabled', 'aria-disabled="true"'])('dims a button with %s', (attribute: string) => {
    mount(`<button class="l-button" ${attribute}>Save</button>`);
    const style = getComputedStyle(host.querySelector('button')!);
    expect(style.opacity).toBe('0.4');
    expect(style.cursor).toBe('not-allowed');
  });
});

describe('A button keeps its edge in forced colors (WCAG 1.4.11)', () => {
  afterEach(() => emulateForcedColors(false));

  // WebKit has no forced colors mode.
  it.skipIf(!CSS.supports('forced-color-adjust', 'none')).each(VARIANTS)(
    'keeps a border for the system to paint — "%s"',
    async (variant: string) => {
      mount(`<button class="l-button" data-variant="${variant}">Save</button>`);
      const button = host.querySelector('button')!;
      expect(getComputedStyle(button).borderTopStyle).toBe('solid');
      expect(parseFloat(getComputedStyle(button).borderTopWidth)).toBeGreaterThanOrEqual(1);

      await emulateForcedColors(true);
      // Polled: the emulation reaches the page a moment after the command returns.
      // Not transparent is what matters: the system color may keep the alpha
      // of the authored one (0.8 in the Chromium of the CI).
      await expect
        .poll(() => parse(getComputedStyle(button).borderTopColor)[3])
        .toBeGreaterThan(0.5);
    },
  );
});
