// oxlint-disable-next-line typescript/triple-slash-reference -- ambient *.css module for the side-effect CSS imports below.
/// <reference path="./a11y/a11y-env.d.ts" />
import { afterEach, describe, expect, it } from 'vite-plus/test';
import type { Tag } from '../../src/html/elements/tag/tag.js';
import { emulateForcedColors, emulatePrint } from './support/media.js';

// What the tag paints, measured with the real tokens: the docs page states it
// under "Built in". The behavior suite (tag.browser.test.ts) loads no tokens.
import '../../src/css/tokens.css';
import '../../src/html/elements/tag/index.js';
import '../../src/html/elements/dialog/index.js';

let host: HTMLElement;

afterEach(async () => {
  host?.remove();
  await emulateForcedColors(false);
  await emulatePrint(false);
});

async function mount(html: string, scheme = 'light'): Promise<Tag[]> {
  host = document.createElement('div');
  host.style.colorScheme = scheme;
  host.innerHTML = html;
  document.body.append(host);
  const tags = [...host.querySelectorAll<Tag>('l-tag')];
  await Promise.all(tags.map((tag) => tag.updateComplete));
  // The end state of each color, not a step of its transition.
  for (const tag of tags) chip(tag).style.transition = 'none';
  return tags;
}

const chip = (tag: Tag) => tag.shadowRoot!.querySelector<HTMLElement>('[part="tag"]')!;
const paintOf = (tag: Tag) => getComputedStyle(chip(tag));

// --- color plumbing ---------------------------------------------------------

const canvas = document.createElement('canvas');
canvas.width = canvas.height = 1;
const ctx = canvas.getContext('2d', { willReadFrequently: true })!;

type Rgb = [number, number, number];

/** CSS colors painted one over the other, the first one opaque, as sRGB. */
function paint(...layers: string[]): Rgb {
  for (const layer of layers) {
    ctx.fillStyle = layer;
    ctx.fillRect(0, 0, 1, 1);
  }
  const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
  return [r, g, b];
}

function luminance(rgb: Rgb): number {
  const [r, g, b] = rgb.map((v) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: Rgb, b: Rgb): number {
  const [x, y] = [luminance(a), luminance(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

/** A token resolved in the color scheme of the host. */
function resolve(token: string): string {
  const probe = document.createElement('span');
  probe.style.color = `var(${token})`;
  host.append(probe);
  const { color } = getComputedStyle(probe);
  probe.remove();
  return color;
}

const SCHEMES = ['light', 'dark'];

describe('A selected tag stands out', () => {
  it.each(SCHEMES)(
    'draws a border told apart from an unselected one at 3:1 in %s mode (WCAG 1.4.1 / RGAA 3.1)',
    async (scheme: string) => {
      const tags = await mount(
        '<l-tag selectable>Remote</l-tag><l-tag selectable selected>Hybrid</l-tag>',
        scheme,
      );
      const page = resolve('--l-color-surface');
      const [off, on] = tags.map((tag) =>
        paint(page, paintOf(tag).backgroundColor, paintOf(tag).borderTopColor),
      );
      expect(contrast(on, off)).toBeGreaterThanOrEqual(3);
      expect(contrast(on, paint(page))).toBeGreaterThanOrEqual(3);
    },
  );

  // `--selected-text-color` alone: the fill is a tint of it, which must stay pale.
  it.each(
    SCHEMES.flatMap((scheme) =>
      ['success', 'warning', 'danger', 'info'].map((name) => [name, scheme] as const),
    ),
  )(
    'keeps a label in the %s text color at 4.5:1 on its own tint in %s mode (WCAG 1.4.3 / RGAA 3.2)',
    async (name: string, scheme: string) => {
      const [tag] = await mount(
        `<l-tag selectable selected style="--selected-text-color: var(--l-color-text-${name})">Delivered</l-tag>`,
        scheme,
      );
      const fill = paintOf(tag).backgroundColor;
      expect(contrast(paint(fill, paintOf(tag).color), paint(fill))).toBeGreaterThanOrEqual(4.5);
    },
  );

  // WebKit has no forced colors mode.
  it.skipIf(!CSS.supports('forced-color-adjust', 'none'))(
    'fills a selected toggle in forced colors, where tints are dropped (WCAG 1.4.1 / RGAA 3.1)',
    async () => {
      const [off, on] = await mount(
        '<l-tag selectable>Remote</l-tag><l-tag selectable selected>Hybrid</l-tag>',
      );
      await emulateForcedColors(true);
      expect(paintOf(on).backgroundColor).not.toBe(paintOf(off).backgroundColor);
      expect(paintOf(on).color).not.toBe(paintOf(off).color);
    },
  );
});

describe('A disabled selectable tag looks disabled', () => {
  it.each([
    'selectable',
    'selectable selected',
    'control="checkbox"',
    'control="checkbox" selected',
  ])('fades the whole chip, once, with %s', async (attrs: string) => {
    const [tag] = await mount(`<l-tag ${attrs} removable disabled>On site</l-tag>`);
    expect(paintOf(tag).opacity).toBe('0.4');
    // A control faded on its own inside the faded chip would nearly vanish.
    for (const control of tag.shadowRoot!.querySelectorAll('button, input')) {
      expect(getComputedStyle(control).opacity).toBe('1');
    }
  });

  it('keeps the label of a tag that is only removable readable', async () => {
    const [tag] = await mount('<l-tag removable disabled>Locked</l-tag>');
    expect(paintOf(tag).opacity).toBe('1');
  });
});

describe('The tag keeps its own shape', () => {
  it('stays a pill in a dialog, which sets its own corner radius', async () => {
    const [plain, inDialog] = await mount(
      '<l-tag>Lyon</l-tag><l-dialog title="Filters"><l-tag>Lyon</l-tag></l-dialog>',
    );
    expect(paintOf(inDialog).borderRadius).toBe(paintOf(plain).borderRadius);
  });

  it('takes a corner radius set on the tag', async () => {
    const [tag] = await mount('<l-tag style="--border-radius: 4px">Lyon</l-tag>');
    expect(paintOf(tag).borderRadius).toBe('4px');
  });
});

describe('A printed tag', () => {
  it('drops the remove button, which paper would show as an empty box', async () => {
    const [tag] = await mount('<l-tag removable>Lyon</l-tag>');
    await emulatePrint(true);
    expect(getComputedStyle(tag.shadowRoot!.querySelector('[part="remove"]')!).display).toBe(
      'none',
    );
  });
});
