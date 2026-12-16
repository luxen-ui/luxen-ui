import { afterEach, describe, expect, it } from 'vite-plus/test';
import '../../src/html/elements/slider/index.js';
import type { Slider } from '../../src/html/elements/slider/slider.js';
import { emulateForcedColors } from './support/media.js';

// The slider's styles ship in its shadow root, but they read the design tokens,
// which `slider.browser.test.ts` does not load. This suite loads them and
// asserts what is painted: where the thumb sits in a right-to-left page, and
// what is left of the rail, the indicator and the disc under forced colors.
import '../../src/css/tokens.css';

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
    const track = part(el, '.track').getBoundingClientRect();
    const thumb = part(el, '.thumb').getBoundingClientRect();
    expect(centerX(thumb)).toBeCloseTo(track.right - track.width * 0.25, 0);
  });

  it('centers the thumb 25% from the left edge in a left-to-right page', async () => {
    const el = await mount(
      `<div style="width: 200px"><l-slider label="Volume" value="25"></l-slider></div>`,
    );
    const track = part(el, '.track').getBoundingClientRect();
    const thumb = part(el, '.thumb').getBoundingClientRect();
    expect(centerX(thumb)).toBeCloseTo(track.left + track.width * 0.25, 0);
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
  });
});
