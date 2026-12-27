// oxlint-disable-next-line typescript/triple-slash-reference -- ambient *.css module for the side-effect CSS imports below.
/// <reference path="./a11y/a11y-env.d.ts" />
import { afterEach, describe, expect, it } from 'vite-plus/test';
import '../../src/elements/input-group/index.js';
import { emulateForcedColors } from './support/media.js';
import { tabInto } from './support/user-event.js';

// What the text-field skins (`.l-input`, `.l-textarea`, `l-input-group`) paint
// and how they size, measured with the real tokens and stylesheets: the docs
// pages state these numbers under "Built in". Component suites load no CSS, so
// they cannot hold them.
import '../../src/css/tokens.css';
import '../../src/elements/input/input.css';
import '../../src/elements/textarea/textarea.css';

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
  probe.style.color = 'var(--l-color-bg-surface)';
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

describe('The adornments of l-input-group', () => {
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

  it('give the clear button a square of 24px or more at the smallest size (WCAG 2.5.8)', async () => {
    mount(`
      <l-input-group size="xs">
        <input type="search" aria-label="Search machines" value="Lathe" />
      </l-input-group>`);
    await customElements.whenDefined('l-input-group');
    await new Promise((r) => setTimeout(r, 0));

    const box = host.querySelector('button')!.getBoundingClientRect();
    expect(box.width).toBeGreaterThanOrEqual(24);
    expect(box.height).toBeGreaterThanOrEqual(24);
  });

  it('keep the field width when the clear button appears, in a shrink-to-fit container', async () => {
    // Tailwind's preflight, unlayered: it must not collapse the hidden button.
    const preflight = document.createElement('style');
    preflight.textContent = `[hidden] { display: none !important; }`;
    document.head.append(preflight);
    try {
      mount(`
        <div style="display: inline-block">
          <l-input-group>
            <input type="search" aria-label="Search machines" />
          </l-input-group>
        </div>`);
      await customElements.whenDefined('l-input-group');
      await new Promise((r) => setTimeout(r, 0));
      const group = host.querySelector('l-input-group')!;
      const empty = group.getBoundingClientRect().width;
      expect(getComputedStyle(host.querySelector('button')!).visibility).toBe('hidden');

      host.querySelector('input')!.value = 'Lathe';
      expect(getComputedStyle(host.querySelector('button')!).visibility).toBe('visible');
      expect(group.getBoundingClientRect().width).toBe(empty);
    } finally {
      preflight.remove();
    }
  });

  it('hide the clear button in a disabled fieldset', async () => {
    mount(`
      <fieldset disabled>
        <l-input-group>
          <input type="search" aria-label="Search machines" value="Lathe" />
        </l-input-group>
      </fieldset>`);
    await customElements.whenDefined('l-input-group');
    await new Promise((r) => setTimeout(r, 0));
    // The fieldset sets no attribute on the input: only the stylesheet sees it.
    host.querySelector<HTMLButtonElement>('button')!.inert = false;

    expect(getComputedStyle(host.querySelector('button')!).visibility).toBe('hidden');
  });

  // WebKit has no forced colors mode.
  it.skipIf(!CSS.supports('forced-color-adjust', 'none'))(
    'keep the clear glyph in the button text color in forced colors (WCAG 1.4.11 / RGAA 3.3)',
    async () => {
      await emulateForcedColors(true);
      mount(`
        <l-input-group>
          <input type="search" aria-label="Search machines" value="Lathe" />
        </l-input-group>`);
      await customElements.whenDefined('l-input-group');
      await new Promise((r) => setTimeout(r, 0));

      const button = host.querySelector('button')!;
      const glyph = getComputedStyle(button, '::before');
      expect(parse(glyph.backgroundColor)).toEqual(parse(getComputedStyle(button).color));
    },
  );

  it('keep hidden children hidden', () => {
    mount(`
      <l-input-group>
        <input aria-label="City" list="cities" />
        <span hidden>Saved</span>
        <button hidden>Undo</button>
        <datalist id="cities"><option>Lyon</option></datalist>
        <div popover>Help</div>
        <template></template>
      </l-input-group>`);
    const shown = [...host.querySelectorAll('l-input-group > :not(input)')].filter(
      (child) => getComputedStyle(child).display !== 'none',
    );
    expect(shown).toEqual([]);
  });

  it('cut a long prefix rather than push the input out', () => {
    mount(`
      <div style="inline-size: 200px">
        <l-input-group>
          <span>https://luxen-ui.dev/elements/</span>
          <input aria-label="Page" />
        </l-input-group>
      </div>`);
    const group = host.querySelector('l-input-group')!.getBoundingClientRect();
    const input = host.querySelector('input')!.getBoundingClientRect();
    expect(input.width).toBeGreaterThanOrEqual(50);
    expect(input.right).toBeLessThanOrEqual(group.right);
  });

  it('keep a short unit whole in a narrow field', () => {
    mount(`
      <div style="inline-size: 120px">
        <l-input-group><input aria-label="Height" /><span>cm</span></l-input-group>
      </div>`);
    const unit = host.querySelector('span')!;
    expect(unit.scrollWidth).toBeLessThanOrEqual(unit.clientWidth);
  });

  it('hold the text of a button, and keep an icon button square', () => {
    mount(`
      <l-input-group>
        <input aria-label="Promo code" />
        <button aria-label="Paste"><span style="inline-size: 1em"></span></button>
        <button>Appliquer</button>
      </l-input-group>`);
    const [icon, text] = host.querySelectorAll('button');
    const box = icon.getBoundingClientRect();
    expect(box.width).toBe(box.height);
    expect(text.scrollWidth).toBeLessThanOrEqual(text.clientWidth);
  });

  it('draw the password toggle with no icon element, another glyph once pressed', async () => {
    mount(`
      <l-input-group password-toggle>
        <input type="password" aria-label="Password" />
      </l-input-group>`);
    await new Promise((r) => setTimeout(r, 0));
    const button = host.querySelector('button')!;
    const glyph = getComputedStyle(button, '::before');
    expect(parseFloat(glyph.width)).toBeGreaterThan(0);
    const masked = glyph.maskImage;
    expect(masked).toContain('url(');

    button.setAttribute('aria-pressed', 'true');
    expect(glyph.maskImage).toContain('url(');
    expect(glyph.maskImage).not.toBe(masked);
  });

  it('leave 8px between a leading icon and the text', () => {
    mount(`
      <l-input-group>
        <l-icon name="lucide:search"></l-icon>
        <input type="search" aria-label="Search machines" />
      </l-input-group>`);
    const icon = host.querySelector('l-icon')!.getBoundingClientRect();
    const input = host.querySelector('input')!.getBoundingClientRect();
    expect(input.left - icon.right).toBe(8);
  });

  it('never let the group exceed a narrow container (WCAG 1.4.10 / RGAA 10.11)', () => {
    mount(`
      <div style="inline-size: 200px">
        <l-input-group><input aria-label="Height" /><span>cm</span></l-input-group>
      </div>`);
    expect(host.querySelector('l-input-group')!.getBoundingClientRect().width).toBe(200);
  });
});
