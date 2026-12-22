import { afterEach, describe, expect, it } from 'vite-plus/test';
import { page } from 'vite-plus/test/browser/context';
import '../../src/css/tokens.css';
import '../../src/html/elements/popover/index.js';
import { userEvent } from './support/user-event.js';
import { waitUntil } from './support/timing.js';

// The panel is slotted into no layout of its own: what its tag inherits from
// the page, and what the browser gives any `[popover]`, must not show in it.

let host: HTMLElement;

afterEach(() => host?.remove());

async function open(wrapper: string, style = '', content = 'Detail') {
  host = document.createElement('div');
  host.innerHTML = `
    <div style="padding: 40px 16px; ${wrapper}">
      <button id="trigger">Details</button>
      <l-popover for="trigger" style="--show-duration: 0ms; ${style}">${content}</l-popover>
    </div>
  `;
  document.body.append(host);
  await userEvent.click(host.querySelector('#trigger'));
  const panel = host.querySelector('l-popover')!.shadowRoot!.querySelector('[popover]')!;
  await waitUntil(() => host.querySelector('#trigger')!.getAttribute('aria-expanded') === 'true');
  return panel;
}

/** The color a token resolves to in the page. */
function tokenColor(token: string) {
  const probe = document.createElement('span');
  probe.style.color = `var(${token})`;
  host.append(probe);
  return getComputedStyle(probe).color;
}

describe('Popover panel', () => {
  it('keeps readable text in a dark header (WCAG 1.4.3 / RGAA 3.2)', async () => {
    const panel = await open('color: white; background: black; --color: white');
    expect(getComputedStyle(panel).color).toBe(tokenColor('--l-color-text-primary'));
  });

  it('leaves out the text settings of a table heading', async () => {
    const panel = await open(
      'font-weight: 700; text-transform: uppercase; text-align: right; white-space: nowrap',
    );
    const { fontWeight, textTransform, textAlign, whiteSpace } = getComputedStyle(panel);
    expect([fontWeight, textTransform, textAlign, whiteSpace]).toEqual([
      '400',
      'none',
      'start',
      'normal',
    ]);
  });

  it('adds no padding around the content', async () => {
    const panel = await open('');
    expect(getComputedStyle(panel).padding).toBe('0px');
  });

  it('fits a 320px screen, 8px from its edges, whatever `--max-width` (WCAG 1.4.10 / RGAA 10.11)', async () => {
    await page.viewport(320, 640);
    try {
      const panel = await open('', '--max-width: 480px', 'word '.repeat(60));
      const { left, right } = panel.getBoundingClientRect();
      expect(left).toBeGreaterThanOrEqual(8);
      expect(right).toBeLessThanOrEqual(312);
    } finally {
      await page.viewport(414, 896);
    }
  });
});
