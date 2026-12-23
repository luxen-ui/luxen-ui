import { afterEach, describe, expect, it } from 'vite-plus/test';
import { page } from 'vite-plus/test/browser/context';
import '../../src/css/tokens.css';
import '../../src/html/elements/dropdown/index.js';
import '../../src/html/elements/dropdown-item/index.js';
import '../../src/html/elements/dropdown-group/index.js';
import '../../src/html/elements/dialog/index.js';
import type { Dropdown } from '../../src/html/elements/dropdown/dropdown.js';
import type { DropdownItem } from '../../src/html/elements/dropdown-item/dropdown-item.js';
import type { Kbd } from '../../src/html/elements/kbd/kbd.js';
import { userEvent } from './support/user-event.js';
import { waitForEvent } from './support/events.js';

// `Mod` is ⌘ on Apple platforms, Ctrl elsewhere: the tests press whichever the
// browser they run in expects.
const APPLE = /Mac|iPhone|iPad/.test(navigator.platform);
const MOD = APPLE ? 'Meta' : 'Control';
const FAST = 'style="--show-duration: 0; --hide-duration: 0"';

let host: HTMLElement;
/** The `value` of every item selected in the page, in order. */
let selected: string[];

afterEach(() => host?.remove());

async function mount(html: string) {
  host = document.createElement('div');
  host.innerHTML = html;
  selected = [];
  host.addEventListener('select', (e) => {
    if (e.target instanceof HTMLInputElement) return;
    selected.push((e.target as DropdownItem).value);
  });
  document.body.append(host);
  await settle();
}

const settle = () => new Promise((r) => setTimeout(r, 30));
const el = () => host.querySelector<Dropdown>('l-dropdown')!;
const item = (value: string) => host.querySelector<DropdownItem>(`[value="${value}"]`)!;
const keys = (value: string) => item(value).shadowRoot!.querySelector<Kbd>('[part="shortcut"]');

async function press(keysToPress: string) {
  await userEvent.keyboard(keysToPress);
  await settle();
}
const mod = (key: string) => `{${MOD}>}${key}{/${MOD}}`;

async function open(dropdown = el()) {
  const shown = waitForEvent(dropdown, 'after-show');
  await userEvent.click(dropdown.querySelector('[slot="trigger"]'));
  await shown;
  await settle();
}

const FIXTURE = `
  <input aria-label="Notes">
  <l-dropdown ${FAST}>
    <button slot="trigger">File</button>
    <l-dropdown-item value="duplicate" shortcut="Mod+E">Duplicate</l-dropdown-item>
    <l-dropdown-item value="archive" shortcut="Mod+Shift+A" disabled>Archive</l-dropdown-item>
    <l-dropdown-item value="wrap" type="checkbox" shortcut="Alt+Z">Wrap lines</l-dropdown-item>
    <l-dropdown-item value="go" shortcut="G">Go to page</l-dropdown-item>
    <l-dropdown-item value="delete" shortcut="Delete">Delete</l-dropdown-item>
    <l-dropdown-item value="move">
      Move to
      <l-dropdown-item slot="submenu" value="design" shortcut="Mod+Shift+D">Design</l-dropdown-item>
    </l-dropdown-item>
  </l-dropdown>`;

describe('An item shows its shortcut', () => {
  it('writes the keys of the platform in an l-kbd', async () => {
    await mount(FIXTURE);
    const kbd = keys('duplicate')!;
    await kbd.updateComplete;
    expect(kbd.localName).toBe('l-kbd');
    const shown = kbd.shadowRoot!.querySelector('[aria-hidden="true"]')!.textContent;
    expect(shown.replace(/\s+/g, '')).toBe(APPLE ? '⌘E' : 'Ctrl+E');
  });

  it('shows none without `shortcut`, once it is removed, or on a parent item', async () => {
    await mount(FIXTURE);
    expect(keys('move')).toBeNull();
    item('move').shortcut = 'Mod+M';
    item('duplicate').removeAttribute('shortcut');
    await settle();
    expect(keys('move')).toBeNull();
    expect(keys('duplicate')).toBeNull();
    await press(mod('e'));
    expect(selected).toEqual([]);
  });
});

describe('The keys select the item', () => {
  it('only when every one is known: `Win+E` does not run on E', async () => {
    await mount(`
      <l-dropdown ${FAST}>
        <button slot="trigger">File</button>
        <l-dropdown-item value="explore" shortcut="Win+E">Explore</l-dropdown-item>
      </l-dropdown>`);
    await press('e');
    expect(selected).toEqual([]);
    const row = item('explore').shadowRoot!.querySelector('[part="item"]')!;
    expect(row.hasAttribute('aria-keyshortcuts')).toBe(false);
  });

  it('from anywhere on the page, menu closed, submenu items included', async () => {
    await mount(FIXTURE);
    await userEvent.click(page.getByRole('textbox', { name: 'Notes' }));
    await press(mod('e'));
    await press(`{${MOD}>}{Shift>}d{/Shift}{/${MOD}}`);
    expect(selected).toEqual(['duplicate', 'design']);
    expect(el().open).toBe(false);
  });

  it('in the open menu, once, and closes it', async () => {
    await mount(FIXTURE);
    await open();
    await press('{ArrowDown}');
    await press(mod('e'));
    expect(selected).toEqual(['duplicate']);
    expect(el().open).toBe(false);
  });

  it('checks a checkbox item, and leaves the open menu open', async () => {
    await mount(FIXTURE);
    await press('{Alt>}z{/Alt}');
    expect(item('wrap').checked).toBe(true);
    await open();
    await press('{Alt>}z{/Alt}');
    expect(item('wrap').checked).toBe(false);
    expect(el().open).toBe(true);
  });

  it('does nothing for a disabled or hidden item, a disabled dropdown, or an item of a disabled parent', async () => {
    await mount(FIXTURE);
    await press(`{${MOD}>}{Shift>}a{/Shift}{/${MOD}}`);
    item('move').disabled = true;
    await press(`{${MOD}>}{Shift>}d{/Shift}{/${MOD}}`);
    item('duplicate').hidden = true;
    await press(mod('e'));
    item('duplicate').hidden = false;
    el().disabled = true;
    await press(mod('e'));
    expect(selected).toEqual([]);
  });

  it('does nothing once the dropdown has left the page', async () => {
    await mount(FIXTURE);
    host.remove();
    await press(mod('e'));
    expect(selected).toEqual([]);
  });

  it('goes to the open menu first when two menus share a key', async () => {
    const menu = (value: string) => `
      <l-dropdown ${FAST}>
        <button slot="trigger">${value}</button>
        <l-dropdown-item value="${value}" shortcut="Mod+E">Duplicate</l-dropdown-item>
      </l-dropdown>`;
    await mount(menu('first') + menu('second'));
    await press(mod('e'));
    await open(host.querySelectorAll<Dropdown>('l-dropdown')[1]);
    await press(mod('e'));
    expect(selected).toEqual(['first', 'second']);
  });

  it('stays quiet behind a modal dialog the menu is not in', async () => {
    await mount(`${FIXTURE}
      <l-dialog title="Delete the report?" open style="--show-duration: 0ms; --hide-duration: 0ms">
        <button autofocus>Delete</button>
      </l-dialog>`);
    await expect.poll(() => document.activeElement?.textContent).toBe('Delete');
    await press(mod('e'));
    expect(selected).toEqual([]);
  });

  it.each(['trigger="contextmenu"', ''])(
    'only while it is open in a menu opened at a point (%s)',
    async (attribute: string) => {
      const area = attribute ? '<p slot="trigger">Area</p>' : '';
      await mount(`
        <l-dropdown ${attribute} ${FAST}>
          ${area}
          <l-dropdown-item value="rename" shortcut="Mod+E">Rename</l-dropdown-item>
        </l-dropdown>`);
      await press(mod('e'));
      expect(selected).toEqual([]);
      el().show({ x: 20, y: 20 });
      await settle();
      await press(mod('e'));
      expect(selected).toEqual(['rename']);
    },
  );
});

describe('Accessibility', () => {
  it('exposes the keys, and leaves them out of the item’s name (WCAG 4.1.2 / RGAA 7.1)', async () => {
    await mount(FIXTURE);
    await open();
    const row = page.getByRole('menuitem', { name: 'Duplicate', exact: true });
    expect(row.element().getAttribute('aria-keyshortcuts')).toBe(`${MOD}+E`);
  });

  it('leaves a key without a modifier to a text field (WCAG 2.1.4 / RGAA 12.10)', async () => {
    await mount(FIXTURE);
    await userEvent.click(page.getByRole('textbox', { name: 'Notes' }));
    await press('g{Delete}');
    expect(selected).toEqual([]);
  });

  it('leaves a letter to the typeahead of the menu, and runs Delete (WCAG 2.1.1 / RGAA 7.3)', async () => {
    await mount(FIXTURE);
    // Opened at a point, the menu takes focus in every browser.
    el().show({ x: 20, y: 20 });
    await settle();
    await press('g');
    expect(selected).toEqual([]);
    expect(el().open).toBe(true);
    await press('{Delete}');
    expect(selected).toEqual(['delete']);
  });
});
