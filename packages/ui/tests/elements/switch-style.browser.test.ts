// oxlint-disable-next-line typescript/triple-slash-reference -- ambient *.css module for the side-effect CSS imports below.
/// <reference path="./a11y/a11y-env.d.ts" />
import { afterEach, describe, expect, it } from 'vite-plus/test';
import { page, server } from 'vite-plus/test/browser/context';
import { emulateForcedColors, emulateMoreContrast, emulateReducedMotion } from './support/media.js';
import { moveMouseAway, userEvent } from './support/user-event.js';

// What the switch skin paints, measured with the real tokens and stylesheet:
// the docs page states these under "Built in". Component suites load no CSS,
// so they cannot hold them.
import '../../src/css/tokens.css';
import '../../src/elements/switch/switch.css';

let host: HTMLElement;

afterEach(async () => {
  host?.remove();
  await emulateForcedColors(false);
  await emulateMoreContrast(false);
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
        const backdrop = surface();
        const track = over(parse(getComputedStyle(input).backgroundColor), backdrop);
        expect(contrast(track, backdrop)).toBeGreaterThanOrEqual(3);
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

      const backdrop = surface();
      const hovered = getComputedStyle(input).backgroundColor;
      expect(hovered).not.toBe(rest);
      expect(contrast(over(parse(hovered), backdrop), backdrop)).toBeGreaterThanOrEqual(3);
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

// --- the I and O marks ------------------------------------------------------

/** A switch large enough to read its marks pixel by pixel. */
const LARGE = (attrs = '') => SWITCH(`style="--size: 40px; transition: none" ${attrs}`);

/**
 * What is drawn at each end of the track, left then right, read on a
 * screenshot: the line `I`, the ring `O`, the `thumb`, or `-` for a bare track.
 * A pixel counts as painted from a contrast of `ratio` with the track.
 */
async function drawn(input: Element, ratio = 3): Promise<string[]> {
  const base64 = await page.screenshot({ element: input, base64: true, save: false });
  const img = new Image();
  img.src = `data:image/png;base64,${base64}`;
  await img.decode();
  const shot = document.createElement('canvas');
  shot.width = img.width;
  shot.height = img.height;
  const pixels = shot.getContext('2d')!;
  pixels.drawImage(img, 0, 0);
  // The screenshot may be larger than the element on a dense screen.
  const scale = img.width / input.getBoundingClientRect().width;
  const at = (x: number, y: number): Rgba => {
    const { data } = pixels.getImageData(Math.floor(x * scale), Math.floor(y * scale), 1, 1);
    return [data[0], data[1], data[2], 1];
  };
  // Between the two ends and above the thumb, the track is always bare.
  const track = at(35, 4);
  return [17.6, 52.4].map((middle) => {
    // Each engine rounds the marks to its own pixels: count the strokes crossed
    // on the way, rather than reading one point.
    const row = Array.from({ length: 21 }, (_, i) => at(middle - 10 + i, 20));
    const painted = row.map((color) => contrast(color, track) >= ratio);
    const strokes = painted.filter((on, i) => on && !painted[i - 1]).length;
    if (painted.every(Boolean)) return 'thumb';
    return ['-', 'I', 'O'][strokes];
  });
}

describe('The I and O marks of .l-switch', () => {
  it('are left out by default', async () => {
    await moveMouseAway();
    mount(LARGE() + LARGE('checked'));
    expect(await drawn(host.children[0])).toEqual(['thumb', '-']);
    expect(await drawn(host.children[1])).toEqual(['-', 'thumb']);
  });

  it.each(SCHEMES)(
    'show with data-on-off-marks, at 3:1 or more on the track in %s mode (WCAG 1.4.11 / RGAA 3.3)',
    async (scheme: string) => {
      await moveMouseAway();
      mount(LARGE('data-on-off-marks') + LARGE('data-on-off-marks checked'), scheme);
      expect(await drawn(host.children[0])).toEqual(['thumb', 'O']);
      expect(await drawn(host.children[1])).toEqual(['I', 'thumb']);
    },
  );

  it('trade places in a right-to-left page', async () => {
    await moveMouseAway();
    mount(LARGE('data-on-off-marks') + LARGE('data-on-off-marks checked')).dir = 'rtl';
    expect(await drawn(host.children[0])).toEqual(['O', 'thumb']);
    expect(await drawn(host.children[1])).toEqual(['thumb', 'I']);
  });

  it('keep their shape while the thumb swells on hover', async () => {
    await moveMouseAway();
    const input = mount(LARGE('data-on-off-marks')).firstElementChild!;
    const rest = getComputedStyle(input).backgroundSize;
    await userEvent.hover(input);
    expect(getComputedStyle(input).backgroundSize).not.toBe(rest);
    expect(await drawn(input)).toEqual(['thumb', 'O']);
  });

  // Playwright's Firefox reports the emulated contrast to `matchMedia` but does
  // not apply it to the stylesheets already in the page.
  it.skipIf(server.browser === 'firefox')(
    'show without the attribute under prefers-contrast: more (WCAG 1.4.1 / RGAA 3.1)',
    async () => {
      await moveMouseAway();
      await emulateMoreContrast(true);
      mount(LARGE() + LARGE('checked'));
      expect(await drawn(host.children[0])).toEqual(['thumb', 'O']);
      expect(await drawn(host.children[1])).toEqual(['I', 'thumb']);
    },
  );

  // WebKit has no forced colors mode.
  it.skipIf(!CSS.supports('forced-color-adjust', 'none')).each(['', 'disabled'])(
    'show without the attribute in forced colors (%s) (WCAG 1.4.1 / RGAA 3.1)',
    async (attrs: string) => {
      await moveMouseAway();
      await emulateForcedColors(true);
      mount(LARGE(attrs) + LARGE(`checked ${attrs}`));
      // The system picks the colors, and Firefox on macOS a pair just under 3:1.
      expect(await drawn(host.children[0], 2)).toEqual(['thumb', 'O']);
      expect(await drawn(host.children[1], 2)).toEqual(['I', 'thumb']);
    },
  );
});
