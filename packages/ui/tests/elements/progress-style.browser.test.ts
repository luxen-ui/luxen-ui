// oxlint-disable-next-line typescript/triple-slash-reference -- ambient *.css module for the side-effect CSS imports below.
/// <reference path="./a11y/a11y-env.d.ts" />
import { afterEach, describe, expect, it } from 'vite-plus/test';
import { page, server } from 'vite-plus/test/browser/context';
import { emulateForcedColors, emulateReducedMotion } from './support/media.js';

// What `.l-progress` paints. The fill and the track live in the browser's own
// shadow tree, out of reach of getComputedStyle, and each engine paints them
// from different pseudo-elements: the suite reads the pixels of a screenshot.
import '../../src/css/tokens.css';
import '../../src/elements/progress/progress.css';

let host: HTMLElement;

afterEach(async () => {
  host?.remove();
  await emulateForcedColors(false);
  await emulateReducedMotion(false);
});

function mount(html: string, scheme = 'light'): HTMLElement {
  host = document.createElement('div');
  host.style.cssText = `width: 200px; background: var(--l-color-bg-surface); color-scheme: ${scheme}`;
  host.innerHTML = html;
  document.body.append(host);
  return host.querySelector('.l-progress')!;
}

/** Black on white, whatever the theme: what is dark is the fill. */
const INK = '--indicator-color: black; --track-color: white; --thickness: 10px';

const bar = (attrs = '', style = INK) =>
  `<progress class="l-progress" aria-label="Upload" style="${style}" ${attrs}></progress>`;

type Rgb = [number, number, number];

/** The pixels along the middle of the bar, left to right or top to bottom. */
async function scan(el: HTMLElement, axis: 'x' | 'y' = 'x'): Promise<Rgb[]> {
  const base64 = await page.screenshot({ element: el, base64: true, save: false });
  const img = new Image();
  img.src = `data:image/png;base64,${base64}`;
  await img.decode();
  const canvas = document.createElement('canvas');
  canvas.width = img.width;
  canvas.height = img.height;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(img, 0, 0);
  const { data } = ctx.getImageData(0, 0, img.width, img.height);
  const length = axis === 'x' ? img.width : img.height;
  return Array.from({ length }, (_, at) => {
    const [x, y] = axis === 'x' ? [at, img.height >> 1] : [img.width >> 1, at];
    const i = (y * img.width + x) * 4;
    return [data[i], data[i + 1], data[i + 2]];
  });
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

/** Where the dark part starts and ends, in percent of the bar. */
function filled(pixels: Rgb[]): [number, number] | null {
  const dark = pixels.map((rgb) => luminance(rgb) < 0.5);
  const start = dark.indexOf(true);
  if (start < 0) return null;
  return [start, dark.lastIndexOf(true) + 1].map((at) => Math.round((at / dark.length) * 100)) as [
    number,
    number,
  ];
}

const near = (value: number) => expect.closeTo(value, -0.7); // within 2.5 points
const at = (pixels: Rgb[], ratio: number) => pixels[Math.floor(pixels.length * ratio)];

describe('The bar shows the amount done', () => {
  it.each([
    ['0.6 of 1', 'value="0.6"', 60],
    ['60 of 100', 'value="60" max="100"', 60],
    ['1 of 1', 'value="1"', 100],
  ])('fills %s from the start of the line', async (_label: string, attrs: string, end: number) => {
    expect(filled(await scan(mount(bar(attrs))))).toEqual([near(0), near(end)]);
  });

  it('fills nothing at 0', async () => {
    expect(filled(await scan(mount(bar('value="0"'))))).toBeNull();
  });

  it('fills from the right in a right-to-left page', async () => {
    const el = mount(`<div dir="rtl">${bar('value="0.3"')}</div>`);
    expect(filled(await scan(el))).toEqual([near(70), near(100)]);
  });

  it.each(['ltr', 'rtl'])('fills a vertical bar from the bottom up, %s', async (dir: string) => {
    const el = mount(
      `<div dir="${dir}" style="height: 100px">${bar('value="0.3" data-orientation="vertical"')}</div>`,
    );
    expect(filled(await scan(el, 'y'))).toEqual([near(70), near(100)]);
  });
});

describe('The bar keeps its size', () => {
  const size = (el: HTMLElement) => {
    const { width, height } = el.getBoundingClientRect();
    return [Math.round(width), Math.round(height)];
  };

  it('is as wide as its container and as thick as `--thickness`', () => {
    expect(size(mount(bar('value="0.6"')))).toEqual([200, 10]);
  });

  it('is not squashed by a full column', () => {
    const el = mount(
      `<div style="display: flex; flex-direction: column; height: 40px; overflow: hidden">${bar('value="0.6"')}<div style="min-height: 200px"></div></div>`,
    );
    expect(size(el)).toEqual([200, 10]);
  });

  it('is not squashed by a long text beside a vertical bar', () => {
    const el = mount(
      `<div style="display: flex; height: 40px">${bar('value="0.6" data-orientation="vertical"')}<span>${'Payment accepted '.repeat(20)}</span></div>`,
    );
    expect(size(el)).toEqual([10, 40]);
  });

  it('is as tall as a row that takes its height from the text', async () => {
    const el = mount(
      `<div style="display: flex">${bar('value="0.6" data-orientation="vertical"')}<span style="height: 60px">Paid</span></div>`,
    );
    // Firefox has no `height: stretch`: the bar keeps its default length there.
    expect(size(el)).toEqual([10, server.browser === 'firefox' ? 40 : 60]);
    expect(size(el.parentElement!)).toEqual([200, 60]);
    expect(filled(await scan(el, 'y'))).toEqual([near(40), near(100)]);
  });

  it.each(['block', 'flex'])('is as tall as a %s parent with a height', (display: string) => {
    const el = mount(
      `<div style="display: ${display}; align-items: center; height: 80px">${bar('value="0.5" data-orientation="vertical"')}</div>`,
    );
    expect(size(el)).toEqual([10, 80]);
  });

  it('keeps a visible length in a parent with no height', async () => {
    const el = mount(`<div>${bar('value="0.5" data-orientation="vertical"')}</div>`);
    expect(size(el)).toEqual([10, 40]);
    expect(filled(await scan(el, 'y'))).toEqual([near(50), near(100)]);
  });

  it('takes the height the page sets on it', () => {
    const el = mount(
      `<div style="height: 80px">${bar('value="0.5" data-orientation="vertical"', `${INK}; height: 30px`)}</div>`,
    );
    expect(size(el)).toEqual([10, 30]);
  });

  it('disappears with `hidden`', () => {
    expect(getComputedStyle(mount(bar('hidden value="0.6"'))).display).toBe('none');
  });
});

describe('The colors follow the CSS custom properties', () => {
  it('paints the track with `--track-color`, in every engine', async () => {
    const el = mount(
      bar(
        'value="0.5"',
        '--track-color: rgb(0, 128, 0); --indicator-color: black; --thickness: 10px',
      ),
    );
    expect(at(await scan(el), 0.75)).toEqual([0, 128, 0]);
  });
});

describe('Accessibility', () => {
  describe('Contrast', () => {
    it.each(['light', 'dark'])(
      'keeps the fill at 3:1 or more against the track and the page in %s mode (WCAG 1.4.11 / RGAA 3.3)',
      async (scheme: string) => {
        const el = mount(bar('value="0.5"', '--thickness: 10px'), scheme);
        const pixels = await scan(el);
        el.style.setProperty('--track-color', 'transparent');
        const surface = at(await scan(el), 0.75);
        expect(contrast(at(pixels, 0.25), at(pixels, 0.75))).toBeGreaterThanOrEqual(3);
        expect(contrast(at(pixels, 0.25), surface)).toBeGreaterThanOrEqual(3);
      },
    );
  });

  describe('Forced colors', () => {
    // WebKit has no forced-colors mode: the emulation only turns the query on.
    it.skipIf(server.browser === 'webkit').each(['', 'data-orientation="vertical"'])(
      'keeps the fill and the outline apart from the page %s (WCAG 1.4.11 / RGAA 3.3)',
      async (orientation: string) => {
        const el = mount(
          `<div style="height: 100px">${bar(`value="0.5" ${orientation}`, '--thickness: 10px')}</div>`,
        );
        await emulateForcedColors(true);
        const pixels = await scan(el, orientation ? 'y' : 'x');
        const [track, fill] = orientation
          ? [at(pixels, 0.25), at(pixels, 0.75)]
          : [at(pixels, 0.75), at(pixels, 0.25)];
        expect(fill).not.toEqual(track);
        expect(getComputedStyle(el).borderTopWidth).toBe('1px');
        expect(getComputedStyle(el).borderTopColor).not.toBe(getComputedStyle(el).backgroundColor);
      },
    );
  });

  describe('Print', () => {
    it('asks the browser to print its colors', () => {
      expect(getComputedStyle(mount(bar('value="0.6"'))).printColorAdjust).toBe('exact');
    });
  });

  describe('Motion of the indeterminate bar', () => {
    // Firefox does not list the animation of `::-moz-progress-bar`, so it
    // can't be stopped at a given time there.
    const animations = () => document.getAnimations() as CSSAnimation[];
    const stopAt = (ms: number) => {
      expect(animations()).toHaveLength(1);
      animations()[0].pause();
      animations()[0].currentTime = ms;
    };

    it.skipIf(server.browser === 'firefox').each([
      ['ltr', 0, 20],
      ['rtl', 80, 100],
    ])('starts from the start of the line, %s', async (dir: string, start: number, end: number) => {
      const el = mount(`<div dir="${dir}">${bar()}</div>`);
      stopAt(200);
      expect(filled(await scan(el))).toEqual([near(start), near(end)]);
    });

    it('stops as soon as a value is set', async () => {
      const el = mount(bar()) as HTMLProgressElement;
      el.value = 0.4;
      expect(animations()).toHaveLength(0);
      expect(filled(await scan(el))).toEqual([near(0), near(40)]);
    });

    it.each(['', 'data-orientation="vertical"'])(
      'fades in place under reduced motion %s (WCAG 2.3.3)',
      async (orientation: string) => {
        const el = mount(`<div style="height: 100px">${bar(orientation)}</div>`);
        await emulateReducedMotion(true);
        const pixels = await scan(el, orientation ? 'y' : 'x');
        // The whole bar, at any time of the fade: at least 40% of black.
        expect(pixels.slice(4, -4).every((rgb) => rgb[0] < 200)).toBe(true);
        if (server.browser === 'firefox') return;
        const moved = (animations()[0].effect as KeyframeEffect)
          .getKeyframes()
          .some((frame) => 'transform' in frame);
        expect(moved).toBe(false);
      },
    );
  });
});
