// oxlint-disable-next-line typescript/triple-slash-reference -- ambient *.css module for the side-effect CSS imports below.
/// <reference path="./a11y/a11y-env.d.ts" />
import { afterEach, describe, expect, it } from 'vite-plus/test';
import { emulateForcedColors, emulateReducedMotion } from './support/media.js';
import { userEvent } from './support/user-event.js';

// What the checkbox and radio skins paint, measured with the real tokens and
// stylesheets: the docs pages state these under "Built in". Component suites
// load no CSS, so they cannot hold them.
import '../../src/css/tokens.css';
import '../../src/css/elements/checkbox.css';
import '../../src/css/elements/radio.css';

let host: HTMLElement;

afterEach(async () => {
  host?.remove();
  await emulateForcedColors(false);
  await emulateReducedMotion(false);
});

/** Reaches the control the way a keyboard user does, so `:focus-visible` matches. */
async function tabTo(markup: string): Promise<Element> {
  mount(`<button type="button">Before</button>${markup}`);
  await userEvent.click(host.querySelector('button')!);
  await userEvent.tab();
  return host.lastElementChild!;
}

function mount(html: string, scheme = 'light'): HTMLElement {
  host = document.createElement('div');
  host.style.colorScheme = scheme;
  host.innerHTML = html;
  document.body.append(host);
  return host;
}

// --- colour plumbing --------------------------------------------------------

const canvas = document.createElement('canvas');
canvas.width = canvas.height = 1;
const ctx = canvas.getContext('2d', { willReadFrequently: true })!;

type Rgba = [number, number, number, number];

/** Any CSS colour (oklch, color-mix, light-dark…) as sRGB + alpha. */
function parse(color: string): Rgba {
  ctx.clearRect(0, 0, 1, 1);
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 1, 1);
  const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
  return [r, g, b, a / 255];
}

/** A (possibly translucent) colour once painted over an opaque backdrop. */
function over(fg: Rgba, bg: Rgba): Rgba {
  const mix = (i: number) => fg[i] * fg[3] + bg[i] * (1 - fg[3]);
  return [mix(0), mix(1), mix(2), 1];
}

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

/** The page colour the controls sit on, in the host's colour scheme. */
function surface(): Rgba {
  const probe = document.createElement('span');
  probe.style.color = 'var(--l-color-surface)';
  host.append(probe);
  const color = parse(getComputedStyle(probe).color);
  probe.remove();
  // Guards the measurements below against an unresolved token build.
  expect(color[3]).toBe(1);
  return color;
}

/** A token's colour in the host's colour scheme. */
function token(name: string): Rgba {
  const probe = document.createElement('span');
  probe.style.color = name.startsWith('--') ? `var(${name})` : name;
  host.append(probe);
  const color = parse(getComputedStyle(probe).color);
  probe.remove();
  return color;
}

const SCHEMES = ['light', 'dark'];
const WHITE: Rgba = [255, 255, 255, 1];

const TOGGLES: Record<string, (attrs?: string) => string> = {
  '.l-checkbox': (attrs = '') =>
    `<input type="checkbox" class="l-checkbox" aria-label="Accept" ${attrs}>`,
  '.l-radio': (attrs = '') => `<input type="radio" class="l-radio" aria-label="Free" ${attrs}>`,
};

for (const [name, markup] of Object.entries(TOGGLES)) {
  describe(`The selected state of ${name}`, () => {
    it.each(SCHEMES)(
      'fills the box at 3:1 or more against the page in %s mode (WCAG 1.4.11 / RGAA 3.3)',
      (scheme: string) => {
        const box = mount(markup('checked'), scheme).firstElementChild!;
        const page = surface();
        const fill = over(parse(getComputedStyle(box).backgroundColor), page);
        expect(contrast(fill, page)).toBeGreaterThanOrEqual(3);
      },
    );

    it.each(SCHEMES)(
      'draws its white mark at 3:1 or more on that fill in %s mode (WCAG 1.4.11 / RGAA 3.3)',
      (scheme: string) => {
        const box = mount(markup('checked'), scheme).firstElementChild!;
        const style = getComputedStyle(box);
        expect(style.backgroundImage).toContain('white');
        const fill = over(parse(style.backgroundColor), surface());
        expect(contrast(WHITE, fill)).toBeGreaterThanOrEqual(3);
      },
    );

    it('is a mark in the box, not a color change alone (WCAG 1.4.1 / RGAA 3.1)', () => {
      mount(markup() + markup('checked'));
      const [off, on] = Array.from(host.children, (el) => getComputedStyle(el).backgroundImage);
      expect(off).toBe('none');
      expect(on).not.toBe('none');
    });
  });

  describe(`The focus ring of ${name}`, () => {
    it('is a 2px outline set 2px off the box on keyboard focus (WCAG 2.4.7 / RGAA 10.7)', async () => {
      const box = await tabTo(markup());

      const style = getComputedStyle(box);
      expect(style.outlineStyle).toBe('solid');
      expect(style.outlineWidth).toBe('2px');
      expect(style.outlineOffset).toBe('2px');
    });

    it.each(SCHEMES)(
      'keeps 3:1 or more against the page in %s mode (WCAG 1.4.11 / RGAA 3.3)',
      (scheme: string) => {
        mount(markup(), scheme);
        expect(contrast(token('--l-focus-ring-color'), surface())).toBeGreaterThanOrEqual(3);
      },
    );
  });

  describe(`The transitions of ${name}`, () => {
    it('are instant under prefers-reduced-motion', async () => {
      const box = mount(markup()).firstElementChild!;
      expect(getComputedStyle(box).transitionDuration).not.toMatch(/^0s(, 0s)*$/);

      await emulateReducedMotion(true);
      expect(getComputedStyle(box).transitionDuration).toMatch(/^0s(, 0s)*$/);
    });
  });

  // WebKit has no forced colors mode.
  describe.skipIf(!CSS.supports('forced-color-adjust', 'none'))(
    `The selected state of ${name} in forced colors`,
    () => {
      it('fills the box with the system Highlight color, so the mark stays visible', async () => {
        await emulateForcedColors(true);
        const box = mount(markup('checked')).firstElementChild!;
        expect(parse(getComputedStyle(box).backgroundColor)).toEqual(token('Highlight'));
      });
    },
  );
}

describe('A partly selected .l-checkbox', () => {
  it('draws a dash, distinct from the checkmark', () => {
    mount(TOGGLES['.l-checkbox']() + TOGGLES['.l-checkbox']('checked'));
    const [mixed, checked] = Array.from(host.querySelectorAll('input'));
    mixed.indeterminate = true;
    const dash = getComputedStyle(mixed).backgroundImage;
    expect(dash).not.toBe('none');
    expect(dash).not.toBe(getComputedStyle(checked).backgroundImage);
  });
});
