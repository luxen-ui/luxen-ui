import { afterEach, beforeEach, describe, expect, it } from 'vite-plus/test';
import { page } from 'vite-plus/test/browser/context';
import '../../src/css/tokens.css';
import '../../src/html/elements/alert-dialog/index.js';
import type { AlertDialog } from '../../src/html/elements/alert-dialog/alert-dialog.js';
import { deepActiveElement } from './support/a11y.js';

// What the reader has in view when the confirmation opens, on a small screen or
// inside a table: the title and the consequence, not the end of the panel.

let host: HTMLElement;

beforeEach(() => page.viewport(320, 640));

afterEach(async () => {
  const el = host?.querySelector<AlertDialog>('l-alert-dialog');
  if (el?.open) el.open = false;
  host?.remove();
  await page.viewport(414, 896);
});

const alert = () => host.querySelector<AlertDialog>('l-alert-dialog')!;
const part = (name: string) => alert().shadowRoot!.querySelector<HTMLElement>(`[part='${name}']`)!;

async function open(body: string, title = 'Delete this project?', wrap = (html: string) => html) {
  host = document.createElement('div');
  host.innerHTML = wrap(`
    <l-alert-dialog title="${title}" style="--show-duration: 0ms; --hide-duration: 0ms">
      ${body}
    </l-alert-dialog>`);
  document.body.append(host);
  await alert().updateComplete;
  alert().open = true;
  await alert().updateComplete;
  await new Promise((r) => setTimeout(r, 0));
}

function expectNoSidewaysScroll() {
  for (const el of [part('dialog'), part('body')]) {
    expect(el.scrollWidth).toBeLessThanOrEqual(el.clientWidth);
    expect(el.scrollLeft).toBe(0);
  }
}

const LONG = 'Its machines, their meter readings and their contracts go too. '.repeat(6);

describe('A confirmation at 400% zoom (320 × 256)', () => {
  it('opens at the top, title in view, with the focus on the panel (WCAG 2.4.3 / RGAA 12.8)', async () => {
    await page.viewport(320, 256);
    await open(LONG);
    const panel = part('dialog');
    expect(panel.scrollHeight).toBeGreaterThan(panel.clientHeight);
    expect(panel.scrollTop).toBe(0);
    expect(deepActiveElement()).toBe(panel);
  });

  it('keeps the focus on cancel when the whole panel fits', async () => {
    await page.viewport(320, 256);
    await open('It cannot be undone.');
    expect(deepActiveElement()?.hasAttribute('data-cancel')).toBe(true);
  });
});

describe('A confirmation on a 320px wide screen (WCAG 1.4.10 / RGAA 10.11)', () => {
  it('breaks a long address in the description', async () => {
    await open('https://files.example.com/exports/2026/12/meter_readings_main_building.csv');
    expectNoSidewaysScroll();
  });

  it('breaks a long file name in the title', async () => {
    await open('It cannot be undone.', 'Delete meter_readings_main_building_december.csv?');
    expectNoSidewaysScroll();
  });
});

describe('Rich content in the description', () => {
  it('keeps a short label in one piece beside a long text', async () => {
    await open(`<div style="display: flex; gap: 8px"><b>Contract</b><p>${LONG}</p></div>`);
    const text = document.createRange();
    text.selectNodeContents(alert().querySelector('b')!);
    expect(text.getClientRects()).toHaveLength(1);
  });
});

describe('Text settings of the page', () => {
  it('follows the alignment set on the element itself', async () => {
    await open(LONG);
    alert().style.textAlign = 'center';
    expect(getComputedStyle(part('body')).textAlign).toBe('center');
  });
});

describe('A confirmation inside a table cell', () => {
  it('does not take the text settings of the cell', async () => {
    await open(
      LONG,
      undefined,
      (html) =>
        `<div style="white-space: nowrap; text-align: end; text-transform: uppercase">${html}</div>`,
    );
    expectNoSidewaysScroll();
    const { textAlign, textTransform } = getComputedStyle(part('body'));
    expect([textAlign, textTransform]).toEqual(['start', 'none']);
  });
});

describe('The confirm button of a danger dialog', () => {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;

  function luminance(color: string): number {
    ctx.clearRect(0, 0, 1, 1);
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 1, 1);
    const [r, g, b] = [...ctx.getImageData(0, 0, 1, 1).data].map((v) => {
      const c = v / 255;
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }

  function contrast(a: string, b: string): number {
    const [x, y] = [luminance(a), luminance(b)];
    return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
  }

  it.each([
    // Dark mode has a lighter bar: the red stands out less, but still does.
    ['light', 3],
    ['dark', 2],
  ])(
    'stands out from the bar and stays readable, in %s mode (WCAG 1.4.3 / RGAA 3.2)',
    async (scheme: string, minimum: number) => {
      await open('It cannot be undone.');
      alert().style.colorScheme = scheme;
      alert().variant = 'danger';
      await alert().updateComplete;
      const button = alert().shadowRoot!.querySelector<HTMLElement>('[data-confirm]')!;
      button.style.transition = 'none';
      const bar = getComputedStyle(part('footer')).backgroundColor;
      const { backgroundColor } = getComputedStyle(button);
      expect(contrast(backgroundColor, bar)).toBeGreaterThan(minimum);

      for (const state of ['', '-hover', '-active']) {
        button.style.backgroundColor = `var(--background-color${state})`;
        const { color, backgroundColor: fill } = getComputedStyle(button);
        expect(contrast(color, fill), `fill${state}`).toBeGreaterThanOrEqual(4.5);
      }
    },
  );
});
