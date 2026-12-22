import { afterEach, describe, expect, it } from 'vite-plus/test';
import '../../src/css/tokens.css';
import '../../src/html/elements/rating/index.js';
import type { Rating } from '../../src/html/elements/rating/rating.js';
import { emulateForcedColors } from './support/media.js';
import { userEvent } from './support/user-event.js';

// What l-rating draws, read from the computed styles with the real tokens.

let host: HTMLElement;

afterEach(async () => {
  host?.remove();
  await emulateForcedColors(false);
});

async function mount(html: string): Promise<Rating> {
  host = document.createElement('div');
  host.innerHTML = html;
  document.body.append(host);
  const el = host.querySelector<Rating>('l-rating')!;
  await settle(el);
  return el;
}

async function settle(el: Rating) {
  await el.updateComplete;
  await new Promise((r) => setTimeout(r, 0));
}

const icons = (el: Rating) => [...el.shadowRoot!.querySelectorAll<HTMLElement>('.icon')];
const targets = (el: Rating) => [...el.shadowRoot!.querySelectorAll<HTMLElement>('.icon-wrapper')];
const image = (icon: Element) => getComputedStyle(icon).backgroundImage;

describe('The stars', () => {
  it('fill the last one by its own fraction, whatever the spacing', async () => {
    const el = await mount(`<l-rating value="3.5" style="--spacing: 10px"></l-rating>`);
    expect(icons(el).map((i) => i.style.getPropertyValue('--_fill'))).toEqual([
      '100%',
      '100%',
      '100%',
      '50%',
      '0%',
    ]);
  });

  it('fill from the right in a right-to-left page', async () => {
    const el = await mount(`<div dir="rtl"><l-rating value="1.5"></l-rating></div>`);
    expect(image(icons(el)[1])).toMatch(/to left|270deg/);
    const [first, second] = icons(el).map((i) => i.getBoundingClientRect().left);
    expect(first).toBeGreaterThan(second);
  });

  it.each(['', 'edit-mode'])(
    'stay visible, filled apart from empty, in forced colors (%s)',
    async (mode: string) => {
      const el = await mount(`<l-rating value="2" ${mode}></l-rating>`);
      await emulateForcedColors(true);
      const [filled, , empty] = icons(el).map(image);
      expect(filled).toContain('gradient');
      const colors = getComputedStyle(icons(el)[0]);
      expect(colors.getPropertyValue('--active-color')).not.toBe(
        colors.getPropertyValue('--inactive-color'),
      );
      expect(colors.forcedColorAdjust ?? 'none').toBe('none');
      expect(empty).toContain('gradient');
    },
  );
});

describe('Edit mode', () => {
  it('gives each star a 24px target by default (WCAG 2.5.8)', async () => {
    const el = await mount(`<l-rating edit-mode></l-rating>`);
    for (const target of targets(el)) {
      const { width, height } = target.getBoundingClientRect();
      expect(Math.min(width, height)).toBeGreaterThanOrEqual(24);
    }
  });

  it('does not stretch the page from inside a scrolling box', async () => {
    await mount(`<div style="height: 100px; overflow: auto">
      <div style="height: 4000px"></div><l-rating edit-mode></l-rating></div>`);
    expect(document.documentElement.scrollHeight).toBeLessThan(2000);
  });

  it('keeps its width while the labels change under the pointer', async () => {
    const el = await mount(
      `<l-rating edit-mode value="1" labels="Bad|Much better than expected|Good"></l-rating>`,
    );
    const { width } = el.getBoundingClientRect();
    await userEvent.hover(targets(el)[1]);
    await settle(el);
    expect(el.shadowRoot!.querySelector('[part="label"]')!.textContent).toBe(
      'Much better than expected',
    );
    expect(el.getBoundingClientRect().width).toBe(width);
  });
});
