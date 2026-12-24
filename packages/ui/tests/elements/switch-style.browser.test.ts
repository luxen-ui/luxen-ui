// oxlint-disable-next-line typescript/triple-slash-reference -- ambient *.css module for the side-effect CSS imports below.
/// <reference path="./a11y/a11y-env.d.ts" />
import { afterEach, describe, expect, it } from 'vite-plus/test';
import { emulateForcedColors, emulateReducedMotion } from './support/media.js';
import { userEvent } from './support/user-event.js';

// What the switch skin paints, measured with the real tokens and stylesheet:
// the docs page states these under "Built in". Component suites load no CSS,
// so they cannot hold them.
import '../../src/css/tokens.css';
import '../../src/elements/switch/switch.css';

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

const SWITCH = (attrs = '') =>
  `<input type="checkbox" role="switch" class="l-switch" aria-label="Email notifications" ${attrs}>`;

describe('The on and off states of .l-switch', () => {
  it('differ by the side the thumb rests on, not by color alone (WCAG 1.4.1 / RGAA 3.1)', () => {
    mount(SWITCH() + SWITCH('checked'));
    const [off, on] = Array.from(host.children, (el) => getComputedStyle(el).backgroundPositionX);
    expect(off).not.toBe(on);
  });

  it('mirror the thumb in a right-to-left page', () => {
    mount(SWITCH() + `<span dir="rtl">${SWITCH()}</span>`);
    const [ltr, rtl] = Array.from(
      host.querySelectorAll('input'),
      (el) => getComputedStyle(el).backgroundPositionX,
    );
    expect(ltr).not.toBe(rtl);
  });

  for (const [state, attrs] of [
    ['off', ''],
    ['on', 'checked'],
  ]) {
    it.each(SCHEMES)(
      `keep the ${state} track at 3:1 or more against the page in %s mode (WCAG 1.4.11 / RGAA 3.3)`,
      (scheme: string) => {
        const input = mount(SWITCH(attrs), scheme).firstElementChild!;
        const page = surface();
        const track = over(parse(getComputedStyle(input).backgroundColor), page);
        expect(contrast(track, page)).toBeGreaterThanOrEqual(3);
      },
    );

    it.each(SCHEMES)(
      `keep the thumb at 3:1 or more on the ${state} track in %s mode (WCAG 1.4.11 / RGAA 3.3)`,
      (scheme: string) => {
        const input = mount(SWITCH(attrs), scheme).firstElementChild!;
        const track = over(parse(getComputedStyle(input).backgroundColor), surface());
        const thumb = over(token('--l-form-control-activated-content-color'), track);
        expect(contrast(thumb, track)).toBeGreaterThanOrEqual(3);
      },
    );
  }
});

describe('The focus ring of .l-switch', () => {
  it('is a 2px outline set 2px off the track on keyboard focus (WCAG 2.4.7 / RGAA 10.7)', async () => {
    const input = await tabTo(SWITCH());

    const style = getComputedStyle(input);
    expect(style.outlineStyle).toBe('solid');
    expect(style.outlineWidth).toBe('2px');
    expect(style.outlineOffset).toBe('2px');
  });
});

describe('The slide of .l-switch', () => {
  it('is instant under prefers-reduced-motion (WCAG 2.3.3)', async () => {
    const input = mount(SWITCH()).firstElementChild!;
    expect(getComputedStyle(input).transitionProperty).toContain('background-position');

    await emulateReducedMotion(true);
    // The track still fades; the thumb neither slides nor squishes.
    expect(getComputedStyle(input).transitionProperty).toBe('background-color');
  });
});

describe('A hovered .l-switch', () => {
  it.each([
    ['off', ''],
    ['on', 'checked'],
  ])(
    'keeps the %s track at 3:1 or more in dark mode, as at rest (WCAG 1.4.11 / RGAA 3.3)',
    async (_state: string, attrs: string) => {
      const input = mount(SWITCH(`style="transition: none" ${attrs}`), 'dark').firstElementChild!;
      const rest = getComputedStyle(input).backgroundColor;
      await userEvent.hover(input);

      const page = surface();
      const hovered = getComputedStyle(input).backgroundColor;
      expect(hovered).not.toBe(rest);
      expect(contrast(over(parse(hovered), page), page)).toBeGreaterThanOrEqual(3);
      expect(contrast(WHITE, parse(hovered))).toBeGreaterThanOrEqual(3);
    },
  );
});

describe('A disabled .l-switch', () => {
  it('does not turn red when it is invalid', () => {
    mount(SWITCH('checked disabled') + SWITCH('checked disabled aria-invalid="true"'));
    const [valid, invalid] = Array.from(
      host.children,
      (el) => getComputedStyle(el).backgroundColor,
    );
    expect(invalid).toBe(valid);
  });
});

describe('The size of .l-switch', () => {
  it('follows the text around it, without a CSS reset in the page', () => {
    const label = mount(`<label style="font-size: 32px">${SWITCH()}</label>`).firstElementChild!;
    expect(label.firstElementChild!.getBoundingClientRect().height).toBe(40);
  });
});

describe('A printed .l-switch', () => {
  it('keeps its track and thumb, which are backgrounds', () => {
    const input = mount(SWITCH()).firstElementChild!;
    expect(getComputedStyle(input).printColorAdjust).toBe('exact');
  });
});

// WebKit has no forced colors mode.
describe.skipIf(!CSS.supports('forced-color-adjust', 'none'))('.l-switch in forced colors', () => {
  it('outlines the track, which loses its fill there', async () => {
    await emulateForcedColors(true);
    const input = mount(SWITCH()).firstElementChild!;
    const style = getComputedStyle(input);
    expect(style.borderTopStyle).toBe('solid');
    expect(style.borderTopWidth).toBe('1px');
  });

  it.each(['', 'disabled'])(
    'shows on and off by the side of the thumb, not by color alone (%s)',
    async (attrs: string) => {
      await emulateForcedColors(true);
      mount(SWITCH(attrs) + SWITCH(`checked ${attrs}`));
      const [off, on] = Array.from(host.children, (el) => getComputedStyle(el));
      // The browser drops a gradient there unless the element opts out.
      expect(off.backgroundImage).toContain('gradient');
      expect(on.backgroundImage).toContain('gradient');
      expect(off.backgroundPositionX).not.toBe(on.backgroundPositionX);
    },
  );

  it('turns the outline to the system Highlight color when on', async () => {
    await emulateForcedColors(true);
    mount(SWITCH() + SWITCH('checked'));
    const [off, on] = Array.from(host.children, (el) => parse(getComputedStyle(el).borderTopColor));
    expect(on).toEqual(token('Highlight'));
    expect(off).not.toEqual(on);
  });
});
