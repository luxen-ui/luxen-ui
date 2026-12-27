import { afterEach, describe, expect, it } from 'vite-plus/test';
import { page, server } from 'vite-plus/test/browser/context';
import '../../src/elements/segmented-control/index.js';
import type { SegmentedControl } from '../../src/elements/segmented-control/segmented-control.js';
import { emulateForcedColors, emulateMoreContrast, emulateReducedMotion } from './support/media.js';
import { tabInto, userEvent } from './support/user-event.js';

// `segmented-control.browser.test.ts` loads no stylesheet, so it cannot see
// what marks the selected segment on screen. This suite loads the tokens and
// the skin and asserts what is painted: the pill, the focus ring, and what is
// left of them under the system's reduced-motion, contrast and forced-colors settings.
import '../../src/css/tokens.css';
import '../../src/elements/segmented-control/segmented-control.css';

let host: HTMLElement;

// Created on load: WebKit updates the media queries already read some frames
// after the preference changes.
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

afterEach(async () => {
  host?.remove();
  await emulateReducedMotion(false);
  await emulateForcedColors(false);
  await emulateMoreContrast(false);
});

const VIEWS = `
  <l-segmented-control label="View" value="list">
    <button value="list">List</button>
    <button value="board">Board</button>
    <button value="calendar">Calendar</button>
  </l-segmented-control>`;

async function mount(html = VIEWS): Promise<void> {
  host = document.createElement('div');
  host.innerHTML = html;
  document.body.append(host);
  await customElements.whenDefined('l-segmented-control');
  const el = host.querySelector<SegmentedControl & { updateComplete: Promise<unknown> }>(
    'l-segmented-control',
  );
  if (el) await el.updateComplete;
}

const control = () => host.querySelector<HTMLElement>('l-segmented-control')!;
const indicator = () => control().querySelector<HTMLElement>('.l-segmented-control-indicator')!;
const pill = () => getComputedStyle(indicator());
const segment = (name: string) => page.getByRole('radio', { name }).element() as HTMLElement;

/** The pill's edges against its segment's, rounded: zeros when it sits right behind it. */
function pillOffset(name: string): number[] {
  const box = indicator().getBoundingClientRect();
  const target = segment(name).getBoundingClientRect();
  return [box.left - target.left, box.right - target.right, box.top - target.top].map(
    (n) => Math.round(n) + 0,
  );
}

/** Relative luminance of any CSS color, over nothing: the colors tested here are opaque. */
function luminance(color: string): number {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1;
  const context = canvas.getContext('2d')!;
  context.fillStyle = color;
  context.fillRect(0, 0, 1, 1);
  const [r, g, b] = [...context.getImageData(0, 0, 1, 1).data].map((channel) => {
    const c = channel / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

/** What a system color keyword resolves to right now. */
function systemColor(keyword: string): string {
  const probe = document.createElement('span');
  probe.style.color = keyword;
  host.append(probe);
  const color = getComputedStyle(probe).color;
  probe.remove();
  return color;
}

describe('The selected segment is marked by more than its text color', () => {
  it('draws a raised pill behind the selected segment (WCAG 1.4.1 / RGAA 3.1)', async () => {
    await mount();

    // Read at once: the pill is there from the first frame, it does not grow.
    expect(pillOffset('List')).toEqual([0, 0, 0]);
    expect(pill().backgroundColor).not.toBe(getComputedStyle(control()).backgroundColor);
    expect(pill().boxShadow).not.toBe('none');
    // Its thin edge. The 3:1 ring is for `prefers-contrast: more`.
    expect(pill().boxShadow).toContain('inset');
  });

  it('slides the pill to the segment the user selects', async () => {
    await mount();
    await userEvent.click(page.getByRole('radio', { name: 'Board' }));
    await expect.poll(() => pillOffset('Board')).toEqual([0, 0, 0]);
  });

  it('keeps the pill on its segment when another label grows', async () => {
    await mount(
      `<div style="width: 360px">${VIEWS.replace('<l-segmented-control', '$& full-width')}</div>`,
    );
    segment('Board').textContent = 'Board of the whole team';
    await expect.poll(() => pillOffset('List')).toEqual([0, 0, 0]);
  });

  for (const scheme of ['light', 'dark']) {
    it(`keeps the labels readable in ${scheme} mode (WCAG 1.4.3 / RGAA 3.2)`, async () => {
      await mount(`<div style="color-scheme: ${scheme}">${VIEWS}</div>`);
      const track = getComputedStyle(control()).backgroundColor;

      expect(contrast(getComputedStyle(segment('Board')).color, track)).toBeGreaterThanOrEqual(4.5);
      expect(
        contrast(getComputedStyle(segment('List')).color, pill().backgroundColor),
      ).toBeGreaterThanOrEqual(4.5);
    });

    // Playwright's Firefox reports the emulated contrast to `matchMedia` but does
    // not apply it to the stylesheets already in the page.
    it.skipIf(server.browser === 'firefox')(
      `rings the pill at 3:1 on the track in ${scheme} mode when more contrast is asked for (WCAG 1.4.11 / RGAA 3.3)`,
      async () => {
        await mount(`<div style="color-scheme: ${scheme}">${VIEWS}</div>`);
        await emulateMoreContrast(true);
        // The ring replaces the soft edge and its 3px blur.
        await expect.poll(() => pill().boxShadow).not.toContain('3px');
        const ring = pill().boxShadow.match(/[a-z]+\([^)]*\)/)![0];
        const track = getComputedStyle(control()).backgroundColor;
        expect(contrast(ring, track)).toBeGreaterThanOrEqual(3);
      },
    );
  }
});

describe('On a narrow screen', () => {
  it('scrolls to the selected segment instead of widening the page (WCAG 1.4.10 / RGAA 10.11)', async () => {
    await mount(`<div style="width: 160px">${VIEWS.replace('"list"', '"calendar"')}</div>`);

    expect(control().offsetWidth).toBe(160);
    expect(host.scrollWidth).toBe(host.clientWidth);
    const box = control().getBoundingClientRect();
    const selected = segment('Calendar').getBoundingClientRect();
    expect(selected.left).toBeGreaterThanOrEqual(box.left - 1);
    expect(selected.right).toBeLessThanOrEqual(box.right + 1);
  });

  it('adds no Tab stop for the scrolling box (WCAG 2.4.3 / RGAA 12.8)', async () => {
    await mount(`<div style="width: 160px">${VIEWS}</div>`);
    await tabInto(host);
    expect(document.activeElement).toBe(segment('List'));
  });
});

describe('A keyboard user sees which segment has focus', () => {
  it('rings the focused segment inside its box (WCAG 2.4.7 / RGAA 10.7)', async () => {
    await mount();
    await tabInto(host);
    const style = getComputedStyle(segment('List'));

    expect(document.activeElement).toBe(segment('List'));
    expect(style.outlineStyle).toBe('solid');
    expect(style.outlineWidth).toBe('2px');
    expect(style.outlineOffset).toBe('-2px');
  });
});

describe('l-segmented-control honours the system display settings', () => {
  it('moves the pill without a transition under reduced motion (WCAG 2.3.3)', async () => {
    await mount();
    expect(pill().transitionDuration).toBe('0.15s');

    await emulateReducedMotion(true);
    await expect.poll(() => reducedMotion.matches, { timeout: 5000 }).toBe(true);

    await expect.poll(() => pill().transitionDuration).toBe('0s');
    // The label only fades from one color to the other.
    expect(getComputedStyle(segment('List')).transitionProperty).toBe('color');
  });

  // WebKit has no forced colors mode.
  it.skipIf(!CSS.supports('forced-color-adjust', 'none'))(
    'keeps the pill in forced colors, with a readable label on it (WCAG 1.4.11 / RGAA 3.3)',
    async () => {
      await emulateForcedColors(true);
      await mount();

      expect(pill().backgroundColor).toBe(systemColor('Highlight'));
      expect(getComputedStyle(segment('List')).color).toBe(systemColor('HighlightText'));
      expect(getComputedStyle(segment('Board')).color).not.toBe(systemColor('HighlightText'));
      // Without it, the browser paints a Canvas box behind the label.
      expect(getComputedStyle(segment('List')).forcedColorAdjust).toBe('none');

      await tabInto(host);
      expect(getComputedStyle(segment('List')).outlineColor).toBe(systemColor('HighlightText'));
    },
  );
});
