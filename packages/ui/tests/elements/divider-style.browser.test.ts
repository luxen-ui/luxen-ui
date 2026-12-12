// oxlint-disable-next-line typescript/triple-slash-reference -- ambient *.css module for the side-effect CSS imports below.
/// <reference path="./a11y/a11y-env.d.ts" />
import { afterEach, describe, expect, it } from 'vite-plus/test';

// The divider's label is drawn by `::after`, which axe does not measure. No
// element import: `l-divider` is styled by a type selector.
import '../../src/css/tokens.css';
import '../../src/css/elements/divider.css';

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

describe('A divider label stays readable (WCAG 1.4.3 / RGAA 3.2)', () => {
  it.each(SCHEMES)(
    'keeps its 14px text at 4.5:1 on the surface — %s',
    (scheme: 'light' | 'dark') => {
      mount('<l-divider label="OR"></l-divider>', scheme);
      const label = getComputedStyle(host.querySelector('l-divider')!, '::after');
      const surface = token('--l-color-surface');
      expect(contrast(over(parse(label.color), surface), surface)).toBeGreaterThanOrEqual(4.5);
    },
  );
});
