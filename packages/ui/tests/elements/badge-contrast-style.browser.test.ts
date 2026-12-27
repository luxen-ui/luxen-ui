// oxlint-disable-next-line typescript/triple-slash-reference -- ambient *.css module for the side-effect CSS imports below.
/// <reference path="./a11y/a11y-env.d.ts" />
import { afterEach, describe, expect, it } from 'vite-plus/test';

// The badge's label is 12px: it owes 4.5:1 on its own fill. The axe suite reads
// the light scheme only and a handful of pairs; this one measures every
// variant of every appearance, in both schemes.
import '../../src/css/tokens.css';
import '../../src/elements/badge/badge.css';
import '../../src/elements/button/button.css';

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

/** Text against its own fill, both composited over what is behind: the page surface by default. */
function textContrast(el: Element, behind = token('--l-color-bg-surface')): number {
  const cs = getComputedStyle(el);
  const fill = over(parse(cs.backgroundColor), behind);
  return contrast(over(parse(cs.color), fill), fill);
}
const APPEARANCES = ['outlined', 'filled', 'filled-outlined', 'accent'];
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
          expect(textContrast(host.querySelector('l-badge')!)).toBeGreaterThanOrEqual(4.5);
        },
      );
    }
  }

  for (const scheme of SCHEMES) {
    for (const button of ['secondary', 'primary', 'destructive']) {
      it.each(APPEARANCES)(
        `stays at 4.5:1 in a ${button} button — %s, ${scheme}`,
        (appearance: string) => {
          const badges = VARIANTS.map(
            (variant) => `<l-badge appearance="${appearance}" variant="${variant}">12</l-badge>`,
          );
          mount(
            `<button class="l-button" data-variant="${button}">Inbox <l-badge>12</l-badge>${badges.join('')}</button>`,
            scheme,
          );
          const fill = parse(getComputedStyle(host.querySelector('button')!).backgroundColor);
          const behind = over(fill, token('--l-color-bg-surface'));
          for (const badge of host.querySelectorAll('l-badge')) {
            expect(textContrast(badge, behind), badge.outerHTML).toBeGreaterThanOrEqual(4.5);
          }
        },
      );
    }
  }
});
