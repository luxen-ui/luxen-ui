import { afterEach, describe, expect, it } from 'vite-plus/test';
import { page } from 'vite-plus/test/browser/context';
import '../../src/css/tokens.css';
import '../../src/html/elements/dropdown/index.js';
import '../../src/html/elements/dropdown-item/index.js';
import '../../src/html/elements/dropdown-group/index.js';
import type { Dropdown } from '../../src/html/elements/dropdown/dropdown.js';
import type { DropdownItem } from '../../src/html/elements/dropdown-item/dropdown-item.js';
import { emulateForcedColors, emulateReducedMotion } from './support/media.js';
import { waitForEvent } from './support/events.js';

// What the skin of l-dropdown guarantees: it fits a phone, its rows are large
// enough, and its marks survive forced colors.

let host: HTMLElement;

// Created on load, like the one the popover controller reads: WebKit updates
// such a query some frames after the preference changes, a new one at once.
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

afterEach(async () => {
  await emulateReducedMotion(false);
  await emulateForcedColors(false);
  await page.viewport(414, 896);
  host?.remove();
});

async function openMenu(items: string, style = '--show-duration: 0; --hide-duration: 0') {
  host = document.createElement('div');
  host.innerHTML = `
    <l-dropdown style="${style}">
      <button slot="trigger">Menu</button>
      ${items}
    </l-dropdown>`;
  document.body.append(host);
  await el().updateComplete;
  const shown = waitForEvent(el(), 'after-show');
  el().open = true;
  await shown;
}

const el = () => host.querySelector<Dropdown>('l-dropdown')!;
const item = (id: string) => host.querySelector<DropdownItem>(`#${id}`)!;
const part = (id: string, name: string) =>
  item(id).shadowRoot!.querySelector<HTMLElement>(`[part="${name}"]`)!;
const panel = () => el().shadowRoot!.querySelector<HTMLElement>('[part="panel"]')!;

/** `color` as the browser computes it here, forced colors included. */
function computedColor(color: string): string {
  const probe = document.createElement('span');
  probe.style.cssText = `forced-color-adjust: none; color: ${color}`;
  host.append(probe);
  const value = getComputedStyle(probe).color;
  probe.remove();
  return value;
}

describe('Accessibility', () => {
  it('wraps a long label inside a 320px-wide screen (WCAG 1.4.10 / RGAA 10.11)', async () => {
    await page.viewport(320, 600);
    await openMenu(
      '<l-dropdown-item id="long">Send a copy of this report to everyone who follows the project</l-dropdown-item>',
    );
    const box = panel().getBoundingClientRect();
    expect(box.left).toBeGreaterThanOrEqual(0);
    expect(box.right).toBeLessThanOrEqual(320);
    expect(panel().scrollWidth).toBeLessThanOrEqual(panel().clientWidth);
  });

  it('keeps a submenu that fits on neither side on screen (WCAG 1.4.10 / RGAA 10.11)', async () => {
    await page.viewport(320, 600);
    await openMenu(`
      <l-dropdown-item id="move">
        Move to another project
        <l-dropdown-item slot="submenu">Marketing website redesign</l-dropdown-item>
      </l-dropdown-item>`);
    item('move').openSubmenu();
    // Set once the submenu is placed: before that, it sits in the corner.
    await expect.poll(() => part('move', 'submenu').style.left).not.toBe('');
    expect(part('move', 'submenu').getBoundingClientRect().right).toBeLessThanOrEqual(320);
    expect(part('move', 'submenu').getBoundingClientRect().left).toBeGreaterThanOrEqual(0);
  });

  it('gives a row at least 24px of height (WCAG 2.5.8)', async () => {
    await openMenu('<l-dropdown-item id="a">A</l-dropdown-item>');
    expect(part('a', 'item').getBoundingClientRect().height).toBeGreaterThanOrEqual(24);
  });

  it('opens without an animation under reduced motion (WCAG 2.3.3)', async () => {
    await openMenu('<l-dropdown-item>A</l-dropdown-item>');
    el().open = false;
    await waitForEvent(el(), 'after-hide');
    el().style.setProperty('--show-duration', '10s');
    await emulateReducedMotion(true);
    await expect.poll(() => reducedMotion.matches, { timeout: 5000 }).toBe(true);
    const shown = waitForEvent(el(), 'after-show', 2000);
    el().open = true;
    await shown;
    expect(getComputedStyle(panel()).opacity).toBe('1');
  });

  // WebKit has no forced colors mode.
  it.skipIf(!CSS.supports('forced-color-adjust', 'none'))(
    'paints the check mark in the system text color in forced colors (WCAG 1.4.11)',
    async () => {
      await openMenu('<l-dropdown-item id="a" type="checkbox" checked>A</l-dropdown-item>');
      await emulateForcedColors(true);
      expect(getComputedStyle(part('a', 'check')).backgroundColor).toBe(
        computedColor('CanvasText'),
      );
    },
  );
});

describe('The text color of an item', () => {
  it('follows --color, which its submenu does not inherit', async () => {
    await openMenu(`
      <l-dropdown-item id="a" style="--color: rgb(1, 2, 3)">
        A <l-dropdown-item id="b" slot="submenu">B</l-dropdown-item>
      </l-dropdown-item>`);
    expect(getComputedStyle(part('a', 'item')).color).toBe('rgb(1, 2, 3)');
    expect(getComputedStyle(part('b', 'item')).color).toBe(
      computedColor('var(--l-color-text-primary)'),
    );
  });

  it('is the danger color on a destructive item', async () => {
    await openMenu('<l-dropdown-item id="a" variant="destructive">A</l-dropdown-item>');
    expect(getComputedStyle(part('a', 'item')).color).toBe(
      computedColor('var(--l-color-text-danger)'),
    );
  });
});
