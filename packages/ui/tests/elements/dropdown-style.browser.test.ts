import { afterEach, describe, expect, it } from 'vite-plus/test';
import { page } from 'vite-plus/test/browser/context';
import '../../src/css/tokens.css';
import '../../src/elements/dropdown/index.js';
import '../../src/elements/dropdown-item/index.js';
import '../../src/elements/dropdown-group/index.js';
import type { Dropdown } from '../../src/elements/dropdown/dropdown.js';
import type { DropdownItem } from '../../src/elements/dropdown-item/dropdown-item.js';
import { emulateForcedColors, emulateReducedMotion } from './support/media.js';
import { waitForEvent } from './support/events.js';
import { deepActiveElement } from './support/a11y.js';
import { canTapWithFinger, pressWithFinger } from './support/touch.js';
import { moveMouseAway, userEvent } from './support/user-event.js';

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

describe('A menu taller than the window, with a header and a footer', () => {
  const ROWS = 20;
  // `tabindex`: a click does not focus a plain button in Safari.
  const items = `
    <div slot="header" style="height: 56px">Jane Cooper</div>
    ${Array.from(
      { length: ROWS },
      (_, i) =>
        `${i % 5 === 4 ? '<hr>' : ''}<l-dropdown-item id="row${i}">Row ${i}</l-dropdown-item>`,
    ).join('')}
    <button slot="footer" id="reset" tabindex="0">Reset</button>`;
  const box = (selector: string) => host.querySelector(selector)!.getBoundingClientRect();

  it.each([
    [414, 360],
    // 1280 × 1024 zoomed to 400%.
    [320, 256],
  ])(
    'keeps both in view and shows each focused row whole, at %i × %i (WCAG 1.4.10, 2.4.11 / RGAA 10.11)',
    async (width: number, height: number) => {
      await page.viewport(width, height);
      await openMenu(items);
      await userEvent.click(host.querySelector('#reset'));
      const cut: string[] = [];
      // Up from the footer to the last row, up to the first one, then back down.
      const keys = [...Array(ROWS).fill('{ArrowUp}'), ...Array(ROWS - 1).fill('{ArrowDown}')];
      for (const key of keys) {
        await userEvent.keyboard(key);
        const row = deepActiveElement()!.getBoundingClientRect();
        // Half a pixel: the browsers round scroll positions.
        if (row.top < box('[slot="header"]').bottom - 0.5 || row.bottom > box('#reset').top + 0.5) {
          cut.push(`${key} ${Math.round(row.top)}-${Math.round(row.bottom)}`);
        }
      }
      expect(cut).toEqual([]);
      expect(deepActiveElement()).toBe(part(`row${ROWS - 1}`, 'item'));
      expect(box('[slot="header"]').top).toBeGreaterThanOrEqual(0);
      expect(box('#reset').bottom).toBeLessThanOrEqual(height);
    },
  );

  it('draws its separators from edge to edge, with nothing to scroll sideways', async () => {
    await page.viewport(414, 360);
    await openMenu(items);
    const menu = el().shadowRoot!.querySelector('[role="menu"]')!;
    expect(menu.scrollWidth).toBe(menu.clientWidth);
    expect(box('hr').left).toBeCloseTo(menu.getBoundingClientRect().left);
    expect(box('hr').width).toBeCloseTo(menu.clientWidth, 0);
  });

  it('leaves the footer button at its own width', async () => {
    await openMenu(items);
    expect(box('#reset').width).toBeLessThan(panel().clientWidth / 2);
  });

  describe('scrolled from its header or its footer', () => {
    const menu = () => el().shadowRoot!.querySelector('[role="menu"]')!;
    const atEnd = (box: Element) => box.scrollHeight - box.clientHeight - box.scrollTop < 1;
    const wheel = (selector: string, y: number) =>
      userEvent.wheel(host.querySelector(selector), { delta: { y } });

    /** Opens the menu at the top of a page that can scroll behind it. */
    async function openOverLongPage(content = items) {
      await page.viewport(414, 360);
      await openMenu(content);
      host.style.height = '3000px';
    }

    afterEach(async () => {
      scrollTo(0, 0);
      await moveMouseAway();
    });

    it.each(['[slot="header"]', '#reset'])(
      'moves the items with the wheel over %s, never the page behind',
      async (selector: string) => {
        await openOverLongPage();
        await wheel(selector, 100);
        await expect.poll(() => menu().scrollTop).toBeGreaterThan(50);
        await wheel(selector, 5000);
        await expect.poll(() => atEnd(menu())).toBe(true);
        // At the end of the items, the wheel goes no further.
        await wheel(selector, 100);
        await new Promise((resolve) => setTimeout(resolve, 200));
        expect(scrollY).toBe(0);
        await wheel(selector, -5000);
        await expect.poll(() => menu().scrollTop).toBe(0);
      },
    );

    it.skipIf(!canTapWithFinger)('moves the items with a finger that slides on it', async () => {
      await openOverLongPage();
      await pressWithFinger('[slot="header"]', { holdMs: 0, moveDownBy: -100 });
      await expect.poll(() => menu().scrollTop).toBeGreaterThan(50);
      expect(scrollY).toBe(0);
    });

    it('leaves the wheel to a field that scrolls its own text', async () => {
      await openOverLongPage(`${items}
        <textarea slot="footer" id="note" rows="2">${'A long note\n'.repeat(20)}</textarea>`);
      await wheel('#note', 40);
      await expect.poll(() => host.querySelector('#note')!.scrollTop).toBeGreaterThan(0);
      expect(menu().scrollTop).toBe(0);
    });

    it('brings a footer into view that has no room left, with the wheel over the items', async () => {
      await openOverLongPage(`
        <div slot="header" style="height: 300px">Jane Cooper</div>
        ${items.replace('height: 56px', 'height: 0')}`);
      expect(box('#reset').bottom).toBeGreaterThan(innerHeight);
      const { left, top } = menu().getBoundingClientRect();
      const row = document.elementFromPoint(left + 20, top + 5)!;
      await userEvent.wheel(row, { delta: { y: 1000 } });
      await expect.poll(() => atEnd(menu())).toBe(true);
      // The pointer did not move: another row is under it now.
      const last = document.elementFromPoint(left + 20, top + 5)!;
      await userEvent.wheel(last, { delta: { y: 1000 } });
      await expect.poll(() => box('#reset').bottom).toBeLessThanOrEqual(innerHeight);
      expect(scrollY).toBe(0);
    });
  });
});

it('takes no room for items that have not loaded yet', async () => {
  await openMenu('<div slot="header" style="height: 56px">Jane Cooper</div>');
  const menu = el().shadowRoot!.querySelector<HTMLElement>('[role="menu"]')!;
  expect(menu.offsetHeight).toBe(0);
});

it('keeps the rows at the inline padding of the panel when `--padding` has two values', async () => {
  await openMenu(
    '<l-dropdown-item id="open">Open</l-dropdown-item>',
    '--show-duration: 0; --hide-duration: 0; --padding: 12px 4px',
  );
  const { left } = panel().getBoundingClientRect();
  // 4px of padding, after the border.
  expect(item('open').getBoundingClientRect().left - left - panel().clientLeft).toBeCloseTo(4);
});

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
