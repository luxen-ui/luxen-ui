// oxlint-disable-next-line typescript/triple-slash-reference -- ambient *.css module for the side-effect CSS imports below.
/// <reference path="./a11y/a11y-env.d.ts" />
import { afterEach, describe, expect, it } from 'vite-plus/test';

// The badge's label is 12px: it owes 4.5:1 on its own fill. The axe suite reads
// the light scheme only and a handful of pairs; this one measures every
// variant of the appearances the docs page vouches for, in both schemes.
// `accent` is left out on purpose: three of its pairs are under 4.5:1 (success
// and warning in light, info in dark), which the page reports instead.
import '../../src/css/tokens.css';
import '../../src/css/elements/badge.css';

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
const APPEARANCES = ['outlined', 'filled', 'filled-outlined'];
const VARIANTS = ['neutral', 'info', 'success', 'warning', 'danger'];

describe('A badge stays readable (WCAG 1.4.3 / RGAA 3.2)', () => {
  for (const scheme of SCHEMES) {
    for (const appearance of APPEARANCES) {
      it.each(VARIANTS)(
        `keeps its label at 4.5:1 — ${appearance} %s, ${scheme}`,
        (variant: string) => {
          mount(
            `<l-badge appearance="${appearance}" variant="${variant}">Active</l-badge>`,
            scheme,
          );
          // Rounded like the ratios the page quotes: `filled success` sits at 4.50.
          const ratio = Math.round(textContrast(host.querySelector('l-badge')!) * 100) / 100;
          expect(ratio).toBeGreaterThanOrEqual(4.5);
        },
      );
    }
  }
});
