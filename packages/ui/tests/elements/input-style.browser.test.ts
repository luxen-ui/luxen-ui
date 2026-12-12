// oxlint-disable-next-line typescript/triple-slash-reference -- ambient *.css module for the side-effect CSS imports below.
/// <reference path="./a11y/a11y-env.d.ts" />
import { afterEach, describe, expect, it } from 'vite-plus/test';
import '../../src/html/elements/input-group/index.js';
import { emulateForcedColors } from './support/media.js';
import { tabInto } from './support/user-event.js';

// What the text-field skins (`.l-input`, `.l-textarea`, `l-input-group`) paint
// and how they size, measured with the real tokens and stylesheets: the docs
// pages state these numbers under "Built in". Component suites load no CSS, so
// they cannot hold them.
import '../../src/css/tokens.css';
import '../../src/css/elements/input.css';
import '../../src/css/elements/textarea.css';

let host: HTMLElement;

afterEach(async () => {
  host?.remove();
  await emulateForcedColors(false);
});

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

/** The page colour the fields sit on, in the host's colour scheme. */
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

const FIELDS: Record<string, (attrs?: string) => string> = {
  '.l-input': (attrs = '') => `<input class="l-input" aria-label="Name" value="Jane" ${attrs}>`,
  '.l-textarea': (attrs = '') =>
    `<textarea class="l-textarea" aria-label="Bio" ${attrs}>Hi</textarea>`,
};

const SCHEMES = ['light', 'dark'];

for (const [name, markup] of Object.entries(FIELDS)) {
  describe(`The text of ${name}`, () => {
    it.each(SCHEMES)(
      'keeps the typed value at 4.5:1 or more in %s mode (WCAG 1.4.3 / RGAA 3.2)',
      (scheme: string) => {
        const field = mount(markup(), scheme).firstElementChild!;
        const style = getComputedStyle(field);
        const fill = over(parse(style.backgroundColor), surface());
        expect(contrast(over(parse(style.color), fill), fill)).toBeGreaterThanOrEqual(4.5);
      },
    );
  });

  describe(`The invalid border of ${name}`, () => {
    it.each(SCHEMES)(
      'keeps 3:1 or more against the page in %s mode (WCAG 1.4.11 / RGAA 3.3)',
      (scheme: string) => {
        const field = mount(markup('aria-invalid="true"'), scheme).firstElementChild!;
        const page = surface();
        const border = over(parse(getComputedStyle(field).borderTopColor), page);
        expect(contrast(border, page)).toBeGreaterThanOrEqual(3);
      },
    );
  });

  describe(`The size of ${name}`, () => {
    it('never exceeds a narrow container (WCAG 1.4.10 / RGAA 10.11)', () => {
      const field = mount(`<div style="inline-size: 200px">${markup()}</div>`).querySelector(
        '[aria-label]',
      )!;
      expect(field.getBoundingClientRect().width).toBe(200);
    });

    it('grows with the root font size, the way text-only zoom changes it (WCAG 1.4.4 / RGAA 10.4)', () => {
      const field = mount(markup()).firstElementChild!;
      const before = field.getBoundingClientRect().height;
      document.documentElement.style.fontSize = '200%';
      try {
        expect(field.getBoundingClientRect().height).toBeGreaterThanOrEqual(before * 1.9);
      } finally {
        document.documentElement.style.fontSize = '';
      }
    });
  });

  // WebKit has no forced colors mode.
  describe.skipIf(!CSS.supports('forced-color-adjust', 'none'))(
    `The focus indicator of ${name} in forced colors`,
    () => {
      it('is a 2px outline set off the field, as the border color is forced (WCAG 2.4.7 / RGAA 10.7)', async () => {
        await emulateForcedColors(true);
        const field = mount(markup()).firstElementChild!;
        await tabInto(host);

        const style = getComputedStyle(field);
        expect(style.outlineStyle).toBe('solid');
        expect(style.outlineWidth).toBe('2px');
        expect(style.outlineOffset).toBe('2px');
      });
    },
  );
}

describe('The buttons of l-input-group', () => {
  it('give the password toggle a square of 24px or more at the smallest size (WCAG 2.5.8)', async () => {
    mount(`
      <l-input-group password-toggle size="xs">
        <input type="password" aria-label="Password" />
      </l-input-group>`);
    await customElements.whenDefined('l-input-group');
    await new Promise((r) => setTimeout(r, 0));

    const box = host.querySelector('button')!.getBoundingClientRect();
    expect(box.width).toBeGreaterThanOrEqual(24);
    expect(box.height).toBeGreaterThanOrEqual(24);
  });

  it('never let the group exceed a narrow container (WCAG 1.4.10 / RGAA 10.11)', () => {
    mount(`
      <div style="inline-size: 200px">
        <l-input-group><input aria-label="Height" /><span>cm</span></l-input-group>
      </div>`);
    expect(host.querySelector('l-input-group')!.getBoundingClientRect().width).toBe(200);
  });
});
