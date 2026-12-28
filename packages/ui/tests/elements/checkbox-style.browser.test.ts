// oxlint-disable-next-line typescript/triple-slash-reference -- ambient *.css module for the side-effect CSS imports below.
/// <reference path="./a11y/a11y-env.d.ts" />
import { afterEach, describe, expect, it } from 'vite-plus/test';
import { emulateForcedColors, emulateReducedMotion } from './support/media.js';
import { page } from 'vite-plus/test/browser/context';
import { userEvent } from './support/user-event.js';
import '../../src/elements/tree/index.js';
import '../../src/elements/tree-item/index.js';

// What the checkbox skin paints, measured with the real tokens and stylesheet:
// the docs page states these under "Built in". Component suites load no CSS, so
// they cannot hold them. The radio has its own suite, `radio-style`.
import '../../src/css/tokens.css';
import '../../src/elements/checkbox/checkbox.css';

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
  probe.style.color = 'var(--l-color-bg-surface)';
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

/** The image that draws the mark of a control, `none` when it shows no mark. */
function markImage(el: Element): string {
  const mark = getComputedStyle(el, '::before');
  return mark.content === 'none' ? 'none' : mark.maskImage;
}

const TOGGLES: Record<string, (attrs?: string) => string> = {
  '.l-checkbox': (attrs = '') =>
    `<input type="checkbox" class="l-checkbox" aria-label="Accept" ${attrs}>`,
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
      'draws its mark at 3:1 or more on that fill in %s mode (WCAG 1.4.11 / RGAA 3.3)',
      (scheme: string) => {
        const box = mount(markup('checked'), scheme).firstElementChild!;
        const style = getComputedStyle(box);
        const mark = parse(getComputedStyle(box, '::before').backgroundColor);
        const fill = over(parse(style.backgroundColor), surface());
        expect(contrast(mark, fill)).toBeGreaterThanOrEqual(3);
      },
    );

    it('is a mark in the box, not a color change alone (WCAG 1.4.1 / RGAA 3.1)', () => {
      mount(markup() + markup('checked'));
      const [off, on] = Array.from(host.children, markImage);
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
    it('fade colors only, so they stay under reduced motion', async () => {
      const box = mount(markup()).firstElementChild!;
      await emulateReducedMotion(true);
      const { transitionProperty, transitionDuration } = getComputedStyle(box);
      expect(transitionProperty).toBe('background-color, border-color');
      expect(transitionDuration).toBe('0.15s');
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

const checkbox = TOGGLES['.l-checkbox'];

/** Mounts one checkbox with its transitions off, so a style reads at its end value. */
function mountStill(attrs = '', scheme = 'light'): HTMLInputElement {
  const box = mount(checkbox(attrs), scheme).querySelector('input')!;
  box.style.transition = 'none';
  return box;
}

describe('A partly selected .l-checkbox', () => {
  it('draws a dash, distinct from the checkmark', () => {
    mount(checkbox() + checkbox('checked'));
    const [mixed, checked] = Array.from(host.querySelectorAll('input'));
    mixed.indeterminate = true;
    expect(markImage(mixed)).toContain('url(');
    expect(markImage(mixed)).not.toBe(markImage(checked));
  });
});

describe('The mark of .l-checkbox', () => {
  it.each(['checked', 'indeterminate'] as const)(
    'takes --l-form-control-activated-content-color when %s',
    (state: 'checked' | 'indeterminate') => {
      const box = mountStill('style="--l-form-control-activated-content-color: rgb(1, 2, 3)"');
      box[state] = true;
      expect(getComputedStyle(box, '::before').backgroundColor).toBe('rgb(1, 2, 3)');
    },
  );

  it('has a line of 2 whole pixels beside 14px text, so a 1x screen keeps it sharp', async () => {
    const box = mountStill();
    box.indeterminate = true;
    host.style.cssText = 'position: fixed; inset: 0 auto auto 0; display: flex; font-size: 14px';
    const shot = await page.elementLocator(box).screenshot({ base64: true, save: false });
    const image = new Image();
    image.src = `data:image/png;base64,${typeof shot === 'string' ? shot : shot.base64}`;
    await image.decode();
    const { width, height } = image;
    const pixels = new OffscreenCanvas(width, height).getContext('2d')!;
    pixels.drawImage(image, 0, 0);
    // The middle column, from top to bottom: the dash is white, the box blue.
    const { data } = pixels.getImageData(Math.floor(width / 2), 0, 1, height);
    const white = Array.from({ length: height }, (_, y) => data[y * 4]).filter((red) => red > 240);
    expect(white.length / (height / 18)).toBe(2);
  });

  it('takes the shape of --checkmark-icon', () => {
    const box = mountStill('checked style="--checkmark-icon: url(data:,custom)"');
    expect(markImage(box)).toContain('data:,custom');
  });

  // WebKit has no forced colors mode.
  it.skipIf(!CSS.supports('forced-color-adjust', 'none'))(
    'takes the system HighlightText color in forced colors (WCAG 1.4.11 / RGAA 3.3)',
    async () => {
      await emulateForcedColors(true);
      const box = mountStill('checked');
      expect(parse(getComputedStyle(box, '::before').backgroundColor)).toEqual(
        token('HighlightText'),
      );
    },
  );

  it.each(['checked', 'indeterminate'] as const)(
    'is printed when %s',
    (state: 'checked' | 'indeterminate') => {
      const box = mountStill();
      box[state] = true;
      expect(getComputedStyle(box).printColorAdjust).toBe('exact');
      expect(getComputedStyle(box, '::before').printColorAdjust).toBe('exact');
    },
  );
});

describe('A hovered .l-checkbox', () => {
  it('keeps the accent border when checked', async () => {
    const box = mountStill('checked');
    await userEvent.hover(box);
    expect(getComputedStyle(box).boxShadow).not.toBe('none');
    expect(parse(getComputedStyle(box).borderTopColor)).toEqual(
      token('--l-form-control-activated-color'),
    );
  });

  it.each(['', 'checked'])('keeps the error border when invalid %s', async (attrs: string) => {
    const box = mountStill(`aria-invalid="true" ${attrs}`);
    await userEvent.hover(box);
    expect(getComputedStyle(box).boxShadow).not.toBe('none');
    expect(parse(getComputedStyle(box).borderTopColor)).toEqual(
      token('--l-form-control-border-color-invalid'),
    );
  });

  it('darkens the border at rest', async () => {
    const box = mountStill();
    await userEvent.hover(box);
    expect(parse(getComputedStyle(box).borderTopColor)).toEqual(
      token('--l-form-control-border-color-hover'),
    );
  });
});

describe('The size of .l-checkbox', () => {
  it('follows the text around it, without a CSS reset', () => {
    mount(`<label style="font-size: 24px">${checkbox()} Newsletter</label>`);
    expect(host.querySelector('input')!.getBoundingClientRect().width).toBe(30);
  });

  it('follows the 14px text of an l-tree', async () => {
    mount(
      '<l-tree aria-label="Files" selection="multiple"><l-tree-item>Photos</l-tree-item></l-tree>',
    );
    const item = host.querySelector('l-tree-item')!;
    await expect
      .poll(() => item.shadowRoot?.querySelector('input')?.getBoundingClientRect().width)
      .toBe(18);
  });

  it('is a whole number of pixels, so a 1x screen draws it square', () => {
    // 1.25em of 15px is 18.75px.
    mount(`<label style="font-size: 15px">${checkbox()} Newsletter</label>`);
    const { width, height } = host.querySelector('input')!.getBoundingClientRect();
    expect([width, height]).toEqual([19, 19]);
  });

  it('leaves a hidden checkbox hidden', () => {
    expect(getComputedStyle(mountStill('hidden')).display).toBe('none');
  });
});
