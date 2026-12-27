// oxlint-disable-next-line typescript/triple-slash-reference -- ambient *.css module for the side-effect CSS imports below.
/// <reference path="./a11y/a11y-env.d.ts" />
import { afterEach, describe, expect, it } from 'vite-plus/test';
import { emulateForcedColors, emulateReducedMotion } from './support/media.js';
import { userEvent } from './support/user-event.js';

// What the radio skin paints, measured with the real tokens and stylesheet: the
// docs page states it under "Built in". Component suites load no CSS.
import '../../src/css/tokens.css';
import '../../src/elements/radio/radio.css';

let host: HTMLElement;

afterEach(async () => {
  host?.remove();
  await userEvent.unhover(document.body);
  await emulateForcedColors(false);
  await emulateReducedMotion(false);
});

function mount(html: string, scheme = 'light'): HTMLInputElement {
  host = document.createElement('div');
  host.style.colorScheme = scheme;
  host.innerHTML = html;
  document.body.append(host);
  return host.querySelector('input')!;
}

const radio = (attrs = '') =>
  `<input type="radio" class="l-radio" name="plan" aria-label="Free" style="transition: none" ${attrs}>`;

// --- color plumbing ---------------------------------------------------------

const canvas = document.createElement('canvas');
canvas.width = canvas.height = 1;
const ctx = canvas.getContext('2d', { willReadFrequently: true })!;

type Rgb = [number, number, number];

/** Any CSS color painted over an opaque backdrop, as sRGB. */
function paint(color: string, backdrop = 'white'): Rgb {
  for (const layer of [backdrop, color]) {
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

/** A color, or a token, resolved in the color scheme of the host. */
function resolve(name: string): string {
  const probe = document.createElement('span');
  probe.style.color = name.startsWith('--') ? `var(${name})` : name;
  host.append(probe);
  const { color } = getComputedStyle(probe);
  probe.remove();
  return color;
}

const SCHEMES = ['light', 'dark'];
const SELECTED: Array<[string, string]> = [
  ['selected', 'checked'],
  ['selected and invalid', 'checked aria-invalid="true"'],
];
const CASES = SCHEMES.flatMap((scheme) =>
  SELECTED.map(([state, attrs]) => [state, scheme, attrs] as const),
);

const border = (el: Element) => getComputedStyle(el).borderTopColor;
const fill = (el: Element) => getComputedStyle(el).backgroundColor;
const dot = (el: Element) => getComputedStyle(el, '::before');

describe('A selected radio stands out', () => {
  it.each(CASES)(
    'fills a %s radio at 3:1 or more against the page in %s mode (WCAG 1.4.11 / RGAA 3.3)',
    (_state: string, scheme: string, attrs: string) => {
      const el = mount(radio(attrs), scheme);
      const page = resolve('--l-color-bg-surface');
      expect(contrast(paint(fill(el), page), paint(page))).toBeGreaterThanOrEqual(3);
    },
  );

  it.each(CASES)(
    'draws the dot of a %s radio at 3:1 or more on that fill in %s mode (WCAG 1.4.11 / RGAA 3.3)',
    (_state: string, scheme: string, attrs: string) => {
      const el = mount(radio(attrs), scheme);
      const behind = fill(el);
      expect(
        contrast(paint(dot(el).backgroundColor, behind), paint(behind)),
      ).toBeGreaterThanOrEqual(3);
    },
  );

  it('shows a dot, not a color change alone (WCAG 1.4.1 / RGAA 3.1)', () => {
    mount(radio() + radio('checked'));
    const [off, on] = Array.from(host.children, dot);
    expect(off.content).toBe('none');
    expect(on.content).not.toBe('none');
    expect(on.maskImage).toContain('svg');
    expect(Number.parseFloat(on.height)).toBeGreaterThan(0);
  });

  it('paints the dot with the token a brand sets for a light accent', () => {
    const el = mount(
      `<div style="--l-form-control-activated-content-color: rgb(1, 2, 3)">${radio('checked')}</div>`,
    );
    expect(dot(el).backgroundColor).toBe('rgb(1, 2, 3)');
  });

  it('draws no dot, and no white square, with `--dot-icon: none`', () => {
    const el = mount(radio('checked'));
    el.style.setProperty('--dot-icon', 'none');
    // `mask: none` alone would show the whole box: a transparent layer hides it.
    expect(dot(el).maskImage).toMatch(/^none, linear-gradient/);
  });

  it('does not move its label', () => {
    mount(
      ['', 'checked'].map((attrs) => `<div>${radio(attrs)}<span>Free</span></div>`).join('') +
        ['', 'checked']
          .map(
            (attrs) =>
              `<div><label style="display: inline-flex; align-items: center">${radio(attrs)}<span>Free</span></label></div>`,
          )
          .join(''),
    );
    const [plainOff, plainOn, flexOff, flexOn] = Array.from(host.children, (row) => {
      const { top, height } = row.getBoundingClientRect();
      return [height, row.querySelector('span')!.getBoundingClientRect().top - top].map(Math.round);
    });
    expect(plainOn).toEqual(plainOff);
    expect(flexOn).toEqual(flexOff);
  });

  it('keeps its fill and its dot in print', () => {
    expect(getComputedStyle(mount(radio('checked'))).printColorAdjust).toBe('exact');
  });
});

describe('Hovering a radio keeps what its border says', () => {
  it('darkens the border of an unselected radio', async () => {
    const el = mount(radio());
    const rest = border(el);
    await userEvent.hover(el);
    expect(border(el)).not.toBe(rest);
  });

  it.each([
    ['selected', 'checked'],
    ['invalid', 'aria-invalid="true"'],
  ])('leaves the border of a radio that is %s', async (_state: string, attrs: string) => {
    const el = mount(radio(attrs));
    const rest = border(el);
    await userEvent.hover(el);
    expect(getComputedStyle(el).boxShadow).not.toBe('none');
    expect(border(el)).toBe(rest);
  });
});

describe('An invalid group', () => {
  const group = (attrs: string, input: string) =>
    `<fieldset role="radiogroup" ${attrs}><legend>Plan</legend>${radio(input)}</fieldset>`;

  it('turns its radios to the error color', () => {
    const el = mount(group('aria-invalid="true"', ''));
    expect(border(el)).toBe(resolve('--l-form-control-border-color-invalid'));
  });

  it('leaves them alone once it is valid again', () => {
    const el = mount(group('aria-invalid="false"', ''));
    expect(border(el)).toBe(resolve('--l-form-control-border-color'));
  });

  it('leaves the radios of a valid group nested in it alone', () => {
    mount(group('aria-invalid="true"', ''));
    const outer = host.querySelector('fieldset')!;
    outer.insertAdjacentHTML('beforeend', group('', '').replace('name="plan"', 'name="slot"'));
    const [own, nested] = host.querySelectorAll('input');
    expect(border(own)).toBe(resolve('--l-form-control-border-color-invalid'));
    expect(border(nested)).toBe(resolve('--l-form-control-border-color'));
  });

  it('turns red inside a valid group', () => {
    mount(`<fieldset>${group('aria-invalid="true"', '')}</fieldset>`);
    expect(border(host.querySelector('input')!)).toBe(
      resolve('--l-form-control-border-color-invalid'),
    );
  });

  it('shows no error on a disabled radio, whichever of the two carries it', () => {
    const el = mount(group('aria-invalid="true"', 'checked disabled aria-invalid="true"'));
    expect(fill(el)).toBe(resolve('--l-form-control-activated-color'));
  });
});

describe('Accessibility', () => {
  describe('Focus management', () => {
    it('draws a 2px outline 2px off the circle on keyboard focus (WCAG 2.4.7 / RGAA 10.7)', async () => {
      mount(`<button type="button">Before</button>${radio()}`);
      await userEvent.click(host.querySelector('button')!);
      await userEvent.tab();
      const style = getComputedStyle(host.querySelector('input')!);
      expect([style.outlineStyle, style.outlineWidth, style.outlineOffset]).toEqual([
        'solid',
        '2px',
        '2px',
      ]);
    });

    it.each(SCHEMES)(
      'keeps that ring at 3:1 or more against the page in %s mode (WCAG 1.4.11 / RGAA 3.3)',
      (scheme: string) => {
        mount(radio(), scheme);
        const page = resolve('--l-color-bg-surface');
        expect(
          contrast(paint(resolve('--l-focus-ring-color'), page), paint(page)),
        ).toBeGreaterThanOrEqual(3);
      },
    );
  });

  describe('Reduced motion', () => {
    it('fades its colors, and moves nothing', async () => {
      const el = mount('<input type="radio" class="l-radio" aria-label="Free">');
      await emulateReducedMotion(true);
      expect(getComputedStyle(el).transitionProperty).toBe('background-color, border-color');
      expect(getComputedStyle(el).transitionDuration).toBe('0.15s');
    });
  });

  // WebKit has no forced colors mode.
  describe.skipIf(!CSS.supports('forced-color-adjust', 'none'))('Forced colors', () => {
    it.each([
      ['selected', 'checked', 'Highlight', 'HighlightText'],
      ['selected and invalid', 'checked aria-invalid="true"', 'Highlight', 'HighlightText'],
      ['selected and disabled', 'checked disabled', 'GrayText', 'Canvas'],
    ])(
      'pairs the fill and the dot of a %s radio from the system palette (WCAG 1.4.11 / RGAA 3.3)',
      async (_state: string, attrs: string, fillColor: string, dotColor: string) => {
        await emulateForcedColors(true);
        const el = mount(radio(attrs));
        expect(fill(el)).toBe(resolve(fillColor));
        expect(dot(el).backgroundColor).toBe(resolve(dotColor));
        expect(getComputedStyle(el).opacity).toBe('1');
      },
    );
  });
});
