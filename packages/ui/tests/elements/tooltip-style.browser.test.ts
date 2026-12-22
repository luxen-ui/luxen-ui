import { afterEach, describe, expect, it } from 'vite-plus/test';
import '../../src/css/tokens.css';
import '../../src/html/elements/tooltip/index.js';
import type { Tooltip } from '../../src/html/elements/tooltip/tooltip.js';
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
  await waitUntil(() => body.matches(':popover-open') && body.dataset.side !== undefined);
  return body;
}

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
      const { color, backgroundColor } = getComputedStyle(body);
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
    expect(getComputedStyle(body).borderTopWidth).toBe('0px');
    await emulateForcedColors(true);
    expect(getComputedStyle(body).borderTopWidth).toBe('1px');
  });
});
