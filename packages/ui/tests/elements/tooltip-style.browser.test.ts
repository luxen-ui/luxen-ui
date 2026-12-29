import { afterEach, describe, expect, it } from 'vite-plus/test';
import '../../src/css/tokens.css';
import '../../src/elements/tooltip/index.js';
import type { Tooltip } from '../../src/elements/tooltip/tooltip.js';
import { emulateForcedColors } from './support/media.js';
import { waitUntil } from './support/timing.js';

// What the bubble looks like wherever the tooltip is written in the page.

let host: HTMLElement;

afterEach(async () => {
  host?.remove();
  await emulateForcedColors(false);
});

async function mountOpen(html: string): Promise<HTMLElement> {
  host = document.createElement('div');
  host.style.padding = '160px 60px';
  host.innerHTML = html;
  document.body.append(host);
  const tooltip = host.querySelector<Tooltip>('l-tooltip')!;
  tooltip.show();
  await tooltip.updateComplete;
  const body = tooltip.shadowRoot!.querySelector<HTMLElement>('[popover]')!;
  await waitUntil(() => body.matches(':popover-open'));
  return body;
}

/** The layer behind the text that draws the bubble and its arrow. */
const drawing = (body: Element) => getComputedStyle(body.querySelector('.shape')!);
const BORDER_SHAPE = CSS.supports('border-shape: circle(50%)');

/** The color of the border: a real one, or sharp shadows around the clipped layer. */
const borderColor = (body: Element) =>
  BORDER_SHAPE
    ? drawing(body).borderTopColor
    : getComputedStyle(body).filter.match(/drop-shadow\((rgba?\([^)]*\)) 1px 0px 0px\)/)?.[1];

const OPTIONS = 'trigger="manual" style="--show-duration: 0ms"';

describe('The text stays inside the bubble', () => {
  it('ignores the text styles of the table header it is written in', async () => {
    const body = await mountOpen(`
      <table style="white-space: nowrap; text-transform: uppercase; text-align: right; letter-spacing: 4px">
        <tr>
          <th>
            <button id="trigger">Stock</button>
            <l-tooltip for="trigger" ${OPTIONS}><span>Units left in every warehouse, reserved orders included</span></l-tooltip>
          </th>
        </tr>
      </table>
    `);
    const text = host.querySelector('span')!.getBoundingClientRect();
    expect(text.right).toBeLessThanOrEqual(body.getBoundingClientRect().right);
    const { textTransform, letterSpacing, fontWeight, textAlign } = getComputedStyle(body);
    expect({ textTransform, letterSpacing, fontWeight, textAlign }).toEqual({
      textTransform: 'none',
      letterSpacing: 'normal',
      fontWeight: '400',
      textAlign: 'start',
    });
  });

  it.skipIf(!CSS.supports('text-wrap: pretty'))(
    'asks for no word alone on the last line, unless the page says otherwise',
    async () => {
      const markup = `<button id="trigger">Quota</button><l-tooltip for="trigger" ${OPTIONS}>Deleted files count for 30 days</l-tooltip>`;
      expect(getComputedStyle(await mountOpen(markup)).textWrap).toBe('pretty');
      host.remove();
      const page = `<style>l-tooltip { text-wrap: balance }</style>${markup}`;
      expect(getComputedStyle(await mountOpen(page)).textWrap).toBe('balance');
    },
  );

  it('breaks a word longer than the bubble', async () => {
    const body = await mountOpen(`
      <button id="trigger">File</button>
      <l-tooltip for="trigger" ${OPTIONS}><span>quarterly_inventory_report_final_version_2042.pdf</span></l-tooltip>
    `);
    const text = host.querySelector('span')!.getBoundingClientRect();
    expect(text.right).toBeLessThanOrEqual(body.getBoundingClientRect().right);
  });
});

describe('Contrast', () => {
  const luminance = (color: string) => {
    const [r, g, b] = color.match(/[\d.]+/g)!.map((channel) => {
      const c = Number(channel) / 255;
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };

  for (const background of ['rgb(255, 214, 10)', 'rgb(67, 56, 202)', 'rgb(220, 38, 38)']) {
    it(`keeps 4.5:1 on ${background} (WCAG 1.4.3 / RGAA 3.2)`, async () => {
      const body = await mountOpen(`
        <button id="trigger">Save</button>
        <l-tooltip for="trigger" trigger="manual" style="--show-duration: 0ms; --background-color: ${background}">Save the draft</l-tooltip>
      `);
      const { color } = getComputedStyle(body);
      const { backgroundColor } = drawing(body);
      expect(backgroundColor).toBe(background);
      const onWhite = /^(rgb\(255, 255, 255\)|color\(srgb 1 1 1\))$/.test(color);
      const text = onWhite ? 1 : 0;
      const [dark, light] = [text, luminance(backgroundColor)].sort((a, b) => a - b);
      expect((light + 0.05) / (dark + 0.05)).toBeGreaterThanOrEqual(4.5);
    });
  }

  it('outlines the bubble under forced colors (WCAG 1.4.11)', async () => {
    const body = await mountOpen(`
      <button id="trigger">Save</button>
      <l-tooltip for="trigger" ${OPTIONS}>Save the draft</l-tooltip>
    `);
    expect(borderColor(body)).toBe('rgba(0, 0, 0, 0)');
    await emulateForcedColors(true);
    expect(borderColor(body)).toMatch(/^rgb/);
    expect(borderColor(body)).not.toBe('rgba(0, 0, 0, 0)');
  });
});

describe('The shape', () => {
  const shape = (body: Element) =>
    BORDER_SHAPE ? drawing(body).getPropertyValue('border-shape') : drawing(body).clipPath;

  // An invalid shape shows the whole box of the layer, larger than the bubble.
  for (const placement of ['top', 'bottom', 'left', 'right']) {
    it(`draws the bubble and its arrow on the ${placement}`, async () => {
      const body = await mountOpen(`
        <button id="trigger" style="margin: 120px 160px">Go</button>
        <l-tooltip for="trigger" placement="${placement}" ${OPTIONS}>Save</l-tooltip>
      `);
      expect(shape(body)).toMatch(/^shape\(/);
      expect(body.dataset.side).toBe(placement);
      const flipped = { top: 'none', left: 'none', bottom: '1 -1', right: '-1 1' }[placement];
      expect(drawing(body).scale).toBe(flipped);
    });
  }

  // The layer goes past the bubble by what it draws there, and nothing without an arrow.
  it('has room for --arrow-size, and none with without-arrow', async () => {
    const body = await mountOpen(`
      <button id="trigger">Go</button>
      <l-tooltip for="trigger" trigger="manual" style="--show-duration: 0ms; --arrow-size: 14px">Save</l-tooltip>
    `);
    expect(drawing(body).top).toBe('-16px');
    host.querySelector<Tooltip>('l-tooltip')!.withoutArrow = true;
    await host.querySelector<Tooltip>('l-tooltip')!.updateComplete;
    expect(drawing(body).top).toBe('-2px');
    expect(shape(body)).toMatch(/^shape\(/);
  });

  it('follows --border-radius, up to half the height of the bubble', async () => {
    const body = await mountOpen(`
      <button id="trigger">Go</button>
      <l-tooltip for="trigger" ${OPTIONS}>Save</l-tooltip>
    `);
    const tooltip = host.querySelector<HTMLElement>('l-tooltip')!;
    // The outline starts at the end of the first corner, past a margin of 8px.
    const corner = () => parseFloat(shape(body).match(/from ([\d.]+)px/)![1]) - 8;
    expect(corner()).toBeCloseTo(10, 1);
    tooltip.style.setProperty('--border-radius', '4px');
    expect(corner()).toBeCloseTo(4, 1);
    tooltip.style.setProperty('--border-radius', '99px');
    expect(corner()).toBeCloseTo(parseFloat(getComputedStyle(body).height) / 2, 1);
  });

  // A corner that ends past the tip makes the outline cross itself.
  for (const [name, attribute] of [
    ['an arrow', ''],
    ['no arrow', 'without-arrow'],
  ]) {
    for (const placement of ['top-start', 'top-end', 'left-start', 'left-end']) {
      it(`goes along the edge without turning back, with ${name} on the ${placement}`, async () => {
        const body = await mountOpen(`
          <button id="trigger" style="margin: 120px 190px; width: 24px; height: 24px; padding: 0"></button>
          <l-tooltip for="trigger" placement="${placement}" ${attribute} trigger="manual"
            style="--show-duration: 0ms; --border-radius: 24px; --max-width: 9rem">Deleted files count for thirty days</l-tooltip>
        `);
        const [side] = placement.split('-');
        expect(body.dataset.side).toBe(side);
        const { width, height } = drawing(body);
        const box = parseFloat(side === 'top' ? width : height);
        // Where each line and curve ends, along the edge: `12px` or `calc(100% - 12px)`.
        const ends = [...shape(body).matchAll(/ to (calc\(.*?\)|\S+) (calc\(.*?\)|[^\s,]+)/g)]
          .map(([, x, y]) => (side === 'top' ? x : y))
          .map((at) => parseFloat(at.match(/[\d.]+px/)![0]) * (at.includes('%') ? -1 : 1))
          .map((at) => (at < 0 ? box + at : at));
        // The far corner, its end, the slope, the tip, the slope, the near corner.
        const edge = ends.slice(3, 9);
        expect(edge).toHaveLength(6);
        for (const [i, at] of edge.slice(1).entries()) {
          expect(at).toBeLessThanOrEqual(edge[i] + 0.1);
        }
      });
    }
  }

  it('takes --border-color, and keeps its size', async () => {
    const body = await mountOpen(`
      <button id="trigger">Go</button>
      <l-tooltip for="trigger" ${OPTIONS}>Save</l-tooltip>
    `);
    const { width, height } = body.getBoundingClientRect();
    host
      .querySelector<HTMLElement>('l-tooltip')!
      .style.setProperty('--border-color', 'rgb(1, 2, 3)');
    expect(borderColor(body)).toBe('rgb(1, 2, 3)');
    expect(body.getBoundingClientRect()).toMatchObject({ width, height });
  });

  it('takes the global --l-tooltip-border-color', async () => {
    const body = await mountOpen(`
      <button id="trigger">Go</button>
      <l-tooltip for="trigger" ${OPTIONS}>Save</l-tooltip>
    `);
    host.style.setProperty('--l-tooltip-border-color', 'rgb(1, 2, 3)');
    expect(borderColor(body)).toBe('rgb(1, 2, 3)');
  });
});
