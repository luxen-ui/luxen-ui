import { afterEach, describe, expect, it } from 'vite-plus/test';
import '../../src/html/elements/slider/index.js';
import type { Slider } from '../../src/html/elements/slider/slider.js';
import { emulateForcedColors } from './support/media.js';

// The slider's styles ship in its shadow root, but they read the design tokens,
// which `slider.browser.test.ts` does not load. This suite loads them and
// asserts what is painted: where the thumb sits in a right-to-left page, and
// what is left of the rail, the indicator and the disc under forced colors.
import '../../src/css/tokens.css';
// The document-level rule that paints a rail before the element upgrades.
import '../../src/css/elements/slider.css';

let host: HTMLElement;

afterEach(async () => {
  host?.remove();
  await emulateForcedColors(false);
});

async function mount(html: string): Promise<Slider> {
  host = document.createElement('div');
  host.innerHTML = html;
  document.body.append(host);
  await customElements.whenDefined('l-slider');
  const el = host.querySelector<Slider>('l-slider')!;
  await el.updateComplete;
  await new Promise((r) => setTimeout(r, 0));
  return el;
}

const part = (el: Slider, selector: string) => el.shadowRoot!.querySelector<HTMLElement>(selector)!;
const centerX = (rect: DOMRect) => rect.left + rect.width / 2;

describe('The thumb sits on its value in either direction', () => {
  it('centers the thumb 25% from the right edge in a right-to-left page', async () => {
    const el = await mount(
      `<div dir="rtl" style="width: 200px"><l-slider label="Volume" value="25"></l-slider></div>`,
    );
    const box = el.getBoundingClientRect();
    const thumb = part(el, '.thumb').getBoundingClientRect();
    expect(centerX(thumb)).toBeCloseTo(box.right - 12 - (box.width - 24) * 0.25, 0);
    // The filled part stops at the center of the thumb.
    expect(part(el, '.indicator').getBoundingClientRect().left).toBeCloseTo(centerX(thumb), 0);
  });

  it('centers the thumb 25% from the left edge in a left-to-right page', async () => {
    const el = await mount(
      `<div style="width: 200px"><l-slider label="Volume" value="25"></l-slider></div>`,
    );
    const box = el.getBoundingClientRect();
    const thumb = part(el, '.thumb').getBoundingClientRect();
    expect(centerX(thumb)).toBeCloseTo(box.left + 12 + (box.width - 24) * 0.25, 0);
    expect(part(el, '.indicator').getBoundingClientRect().right).toBeCloseTo(centerX(thumb), 0);
  });

  it('fills the rail between the two thumbs of a range', async () => {
    const el = await mount(
      `<div style="width: 200px"><l-slider label="Price" range min-value="20" max-value="70"></l-slider></div>`,
    );
    const [min, max] = [...el.shadowRoot!.querySelectorAll('.thumb')].map((t) =>
      centerX(t.getBoundingClientRect()),
    );
    const indicator = part(el, '.indicator').getBoundingClientRect();
    expect(indicator.left).toBeCloseTo(min, 0);
    expect(indicator.right).toBeCloseTo(max, 0);
  });
});

describe('The slider stays inside its own box', () => {
  it.each([0, 100])('adds no scrollbar to its container at %i', async (value: number) => {
    const el = await mount(
      `<div style="width: 200px; overflow: auto"><l-slider label="Volume" value="${value}"></l-slider></div>`,
    );
    const box = el.getBoundingClientRect();
    const thumb = part(el, '.thumb').getBoundingClientRect();
    expect(thumb.left).toBeGreaterThanOrEqual(box.left);
    expect(thumb.right).toBeLessThanOrEqual(box.right);
    expect(el.parentElement!.scrollWidth).toBe(200);
  });

  it('grows with a larger thumb', async () => {
    const el = await mount(
      `<l-slider label="Volume" value="40" style="--thumb-size: 40px"></l-slider>`,
    );
    expect(el.offsetHeight).toBe(40);
  });
});

describe('A vertical slider', () => {
  it('is only as wide as its thumb, and as tall as --length', async () => {
    const el = await mount(
      `<l-slider label="Volume" orientation="vertical" value="25" style="--length: 200px"></l-slider>`,
    );
    const box = el.getBoundingClientRect();
    expect(box.width).toBe(24);
    const thumb = part(el, '.thumb').getBoundingClientRect();
    const center = thumb.top + thumb.height / 2;
    expect(center).toBeCloseTo(
      part(el, '.base').getBoundingClientRect().bottom - 12 - 176 * 0.25,
      0,
    );
    expect(part(el, '.indicator').getBoundingClientRect().top).toBeCloseTo(center, 0);
  });
});

describe('The value tooltip follows the tooltip tokens', () => {
  it('takes --l-tooltip-border-color on the bubble and its caret, and keeps its size', async () => {
    const el = await mount(`<l-slider label="Volume" value="40" with-tooltip></l-slider>`);
    const tooltip = part(el, '.tooltip');
    const size = [tooltip.offsetWidth, tooltip.offsetHeight];
    el.style.setProperty('--l-tooltip-border-color', 'rgb(1, 2, 3)');
    expect(getComputedStyle(tooltip).borderTopColor).toBe('rgb(1, 2, 3)');
    expect(getComputedStyle(tooltip, '::after').borderBottomColor).toBe('rgb(1, 2, 3)');
    expect([tooltip.offsetWidth, tooltip.offsetHeight]).toEqual(size);
  });
});

describe('Accessibility', () => {
  describe('Display', () => {
    it('keeps the rail, the filled part and the disc visible under forced colors (WCAG 1.4.11 / RGAA 3.3)', async () => {
      const el = await mount(`<l-slider label="Volume" value="40"></l-slider>`);
      await emulateForcedColors(true);
      const track = getComputedStyle(part(el, '.track'));
      const indicator = getComputedStyle(part(el, '.indicator'));
      const disc = getComputedStyle(part(el, '.thumb'), '::before');
      const surface = getComputedStyle(document.body).backgroundColor;
      // The rail is drawn by its outline, the filled part and the disc ring in
      // a system color that differs from the page.
      expect(track.outlineStyle).toBe('solid');
      expect(parseFloat(track.outlineWidth)).toBeGreaterThan(0);
      expect(indicator.backgroundColor).not.toBe(surface);
      expect(disc.borderTopColor).toBe(indicator.backgroundColor);
    });

    it('outlines the value tooltip under forced colors, without its caret', async () => {
      const el = await mount(`<l-slider label="Volume" value="40" with-tooltip></l-slider>`);
      await emulateForcedColors(true);
      const tooltip = part(el, '.tooltip');
      // The rail is outlined in CanvasText too.
      const { outlineColor } = getComputedStyle(part(el, '.track'));
      expect(getComputedStyle(tooltip).borderTopColor).toBe(outlineColor);
      expect(getComputedStyle(tooltip, '::after').display).toBe('none');
    });
  });
});
