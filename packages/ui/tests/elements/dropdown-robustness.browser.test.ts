import { afterEach, describe, expect, it } from 'vite-plus/test';
import { page } from 'vite-plus/test/browser/context';
import '../../src/css/tokens.css';
import '../../src/html/elements/dropdown/index.js';
import '../../src/html/elements/dropdown-item/index.js';
import '../../src/html/elements/dropdown-group/index.js';
import type { Dropdown } from '../../src/html/elements/dropdown/dropdown.js';
import { DropdownSelectEvent } from '../../src/html/elements/dropdown/dropdown.js';
import type { DropdownItem } from '../../src/html/elements/dropdown-item/dropdown-item.js';
import { deepActiveElement } from './support/a11y.js';
import { userEvent } from './support/user-event.js';
import { waitForEvent } from './support/events.js';

// l-dropdown inside a living app: moved in the page, its items disabled or
// removed while it is open, its events canceled, focus moved by a listener,
// and its parts slotted through another element.

let host: HTMLElement;

afterEach(() => host?.remove());

async function mount(html: string) {
  host = document.createElement('div');
  host.innerHTML = html;
  document.body.append(host);
  await settle();
}

/** The panel's updates, its zero-duration animations and the queued events. */
async function settle() {
  await new Promise((r) => setTimeout(r, 0));
  await Promise.all(
    [...host.querySelectorAll<Dropdown>('l-dropdown')].flatMap((dropdown) =>
      [...(dropdown.shadowRoot?.querySelectorAll('[popover]') ?? [])]
        .flatMap((panel) => panel.getAnimations())
        .map((animation) => animation.finished.catch(() => undefined)),
    ),
  );
  await new Promise((r) => setTimeout(r, 0));
}

const el = () => host.querySelector<Dropdown>('l-dropdown')!;
const byId = <T extends HTMLElement = HTMLElement>(id: string) => host.querySelector<T>(`#${id}`)!;
const item = (id: string) => byId<DropdownItem>(id);
const row = (name: string) => page.getByText(name, { exact: true });
const panel = () => el().shadowRoot!.querySelector<HTMLElement>('[popover]')!;
const isOpen = () => panel().matches(':popover-open');
const trigger = () => byId('trigger');

/** The id of the element that has focus, or of the item whose row has it. */
function focused(): string {
  const active = deepActiveElement();
  const root = active?.getRootNode();
  const owner = root instanceof ShadowRoot && !active?.id ? root.host : active;
  return owner?.id || (owner?.localName ?? '');
}

const FAST = 'style="--show-duration: 0; --hide-duration: 0"';

const FIXTURE = `
  <l-dropdown ${FAST}>
    <button id="trigger" slot="trigger">Menu</button>
    <l-dropdown-item id="copy" value="copy">Copy</l-dropdown-item>
    <l-dropdown-item id="cut" value="cut">Cut</l-dropdown-item>
    <l-dropdown-item id="folder" value="folder">New folder</l-dropdown-item>
    <l-dropdown-item id="wrap" type="checkbox">Wrap lines</l-dropdown-item>
    <l-dropdown-item id="zoom" type="checkbox">Zoom in</l-dropdown-item>
  </l-dropdown>
  <input id="field" value="Report" />
`;

const SUBMENU_FIXTURE = `
  <l-dropdown ${FAST}>
    <button id="trigger" slot="trigger">Menu</button>
    <l-dropdown-item id="move">
      Move to
      <l-dropdown-item id="design" slot="submenu">Design</l-dropdown-item>
      <l-dropdown-item id="archive" slot="submenu">Archive</l-dropdown-item>
    </l-dropdown-item>
    <l-dropdown-item id="rename">Rename</l-dropdown-item>
  </l-dropdown>
`;

async function openByClick() {
  const shown = waitForEvent(el(), 'after-show');
  await userEvent.click(trigger());
  await shown;
  await settle();
}

/** Opens the menu from the keyboard: focus is on its first item. */
async function openByKey(key = '{Enter}') {
  await userEvent.tab();
  const shown = waitForEvent(el(), 'after-show');
  await userEvent.keyboard(key);
  await shown;
  await settle();
}

async function press(keys: string) {
  await userEvent.keyboard(keys);
  await settle();
}

describe('A menu moved in the page while it is open', () => {
  it('comes back closed, and its trigger opens it on the first click', async () => {
    await mount(FIXTURE);
    await openByClick();
    host.append(el());
    await settle();
    expect(el().open).toBe(false);
    expect(trigger().getAttribute('aria-expanded')).toBe('false');
    await openByClick();
    expect(isOpen()).toBe(true);
  });

  it('opens its context menu again on the next right-click', async () => {
    await mount(`
      <l-dropdown trigger="contextmenu" ${FAST}>
        <p id="trigger" slot="trigger">Area</p>
        <l-dropdown-item>Open</l-dropdown-item>
      </l-dropdown>`);
    await userEvent.click(trigger(), { button: 'right' });
    await settle();
    host.append(el());
    await settle();
    await userEvent.click(trigger(), { button: 'right' });
    await settle();
    expect(isOpen()).toBe(true);
  });

  it('comes back with its submenus closed', async () => {
    await mount(SUBMENU_FIXTURE);
    await openByKey();
    await press('{ArrowRight}');
    expect(item('move').submenuOpen).toBe(true);
    host.append(el());
    await settle();
    expect(item('move').submenuOpen).toBe(false);
  });
});

describe('Going from the mouse to the keyboard', () => {
  it('the arrow keys and Space go on from the checkbox item just clicked', async () => {
    await mount(FIXTURE);
    await openByClick();
    await userEvent.click(row('Wrap lines'));
    await settle();
    expect(item('wrap').checked).toBe(true);
    await press(' ');
    expect(item('wrap').checked).toBe(false);
    await press('{ArrowDown}');
    expect(focused()).toBe('zoom');
  });

  it('ArrowRight enters the submenu of the parent item just clicked', async () => {
    await mount(SUBMENU_FIXTURE);
    await openByClick();
    await userEvent.click(page.getByRole('menuitem', { name: 'Move to' }));
    await settle();
    await press('{ArrowRight}');
    expect(focused()).toBe('design');
  });
});

describe('A pointer resting where the menu opens', () => {
  /** Longer than the 100ms after which a hovered row takes focus. */
  const hoverDelay = () => new Promise((r) => setTimeout(r, 250));

  /** Leaves the pointer where the row will be, with the menu closed. */
  async function restOn(name: string) {
    el().show();
    await settle();
    await userEvent.hover(row(name));
    await hoverDelay();
    el().open = false;
    await settle();
  }

  it('leaves focus on the first item of a menu opened from the keyboard (WCAG 2.4.3 / RGAA 12.8)', async () => {
    await mount(FIXTURE);
    await restOn('New folder');
    await openByKey();
    await hoverDelay();
    expect(focused()).toBe('copy');
  });

  it('hovers the row again once it moves', async () => {
    await mount(SUBMENU_FIXTURE);
    await restOn('Rename');
    await openByClick();
    await userEvent.hover(page.getByRole('menuitem', { name: 'Move to' }));
    await expect.poll(() => item('move').submenuOpen).toBe(true);
  });
});

describe('Handling a selection', () => {
  it('focus moved by a select listener stays there', async () => {
    await mount(FIXTURE);
    // What an app does to rename in place.
    el().addEventListener('select', () => byId('field').focus());
    await openByKey();
    await press('{Enter}');
    expect(isOpen()).toBe(false);
    expect(focused()).toBe('field');
  });

  it('a native dialog opened by a select listener gives focus back to the trigger', async () => {
    await mount(`${FIXTURE}<dialog id="dialog"><button id="ok">OK</button></dialog>`);
    el().addEventListener('select', () => byId<HTMLDialogElement>('dialog').showModal());
    await openByKey();
    await press('{Enter}');
    expect(focused()).toBe('ok');
    await press('{Escape}');
    expect(focused()).toBe('trigger');
  });

  it('is fired on the item, with its value, and bubbles to the dropdown', async () => {
    await mount(FIXTURE);
    const heard: string[] = [];
    item('copy').addEventListener('select', (e) => heard.push(`item ${e.value}`));
    el().addEventListener('select', (e) => heard.push(`dropdown ${e.value} ${e.item.id}`));
    await openByKey();
    await press('{Enter}');
    expect(heard).toEqual(['item copy', 'dropdown copy copy']);
  });

  it('a canceled select keeps the menu open, with focus on the item', async () => {
    await mount(FIXTURE);
    el().addEventListener('select', (e) => e.preventDefault());
    await openByKey('{ArrowDown}');
    await press('{ArrowDown}{Enter}');
    expect(isOpen()).toBe(true);
    expect(focused()).toBe('cut');
  });

  it('text selected in a footer field fires no select on the dropdown', async () => {
    await mount(`
      <l-dropdown ${FAST}>
        <button id="trigger" slot="trigger">Menu</button>
        <l-dropdown-item>Open</l-dropdown-item>
        <input id="search" slot="footer" value="Report" />
      </l-dropdown>`);
    const events: Event[] = [];
    let native = 0;
    byId('search').addEventListener('select', () => native++);
    el().addEventListener('select', (e) => events.push(e));
    await openByClick();
    await userEvent.dblClick(byId('search'));
    await expect.poll(() => native).toBeGreaterThan(0);
    expect(events.every((e) => e instanceof DropdownSelectEvent)).toBe(true);
    expect(events).toHaveLength(0);
  });
});

describe('Items that change while the menu is open', () => {
  it('Enter does nothing on a focused item that was just disabled', async () => {
    await mount(FIXTURE);
    const heard: Event[] = [];
    el().addEventListener('select', (e) => heard.push(e));
    await openByKey();
    item('copy').disabled = true;
    await settle();
    await press('{Enter}');
    expect(heard).toHaveLength(0);
    expect(isOpen()).toBe(true);
  });

  it('ArrowUp goes to the item just above one that was just disabled', async () => {
    await mount(FIXTURE);
    await openByKey();
    await press('{ArrowDown}{ArrowDown}');
    item('folder').disabled = true;
    await settle();
    await press('{ArrowUp}');
    expect(focused()).toBe('cut');
  });

  it('focus moves to the next item when the focused one is removed (WCAG 2.4.3 / RGAA 12.8)', async () => {
    await mount(FIXTURE);
    await openByKey();
    await press('{ArrowDown}');
    item('cut').remove();
    await settle();
    expect(focused()).toBe('folder');
  });

  it('focus moves within a submenu, then to its parent item once it is empty', async () => {
    await mount(SUBMENU_FIXTURE);
    await openByKey();
    await press('{ArrowRight}');
    item('design').remove();
    await settle();
    expect(focused()).toBe('archive');
    item('archive').remove();
    await settle();
    expect(focused()).toBe('move');
  });

  it('a parent item that is disabled closes its submenu and takes focus back', async () => {
    await mount(SUBMENU_FIXTURE);
    await openByKey();
    await press('{ArrowRight}');
    item('move').disabled = true;
    await settle();
    expect(item('move').submenuOpen).toBe(false);
    expect(focused()).toBe('move');
  });
});

describe('Opening and closing from code', () => {
  it('fires after-show at the end of the animation, not at its start', async () => {
    await mount(FIXTURE);
    el().style.setProperty('--show-duration', '300ms');
    const shown = waitForEvent(el(), 'after-show');
    const start = performance.now();
    el().open = true;
    await shown;
    expect(performance.now() - start).toBeGreaterThan(250);
  });

  it('the open property fires the same four events as the methods', async () => {
    await mount(FIXTURE);
    const heard: string[] = [];
    for (const name of ['show', 'after-show', 'hide', 'after-hide']) {
      el().addEventListener(name, () => heard.push(name));
    }
    el().open = true;
    await settle();
    el().open = false;
    await settle();
    expect(heard).toEqual(['show', 'after-show', 'hide', 'after-hide']);
  });

  it('a canceled show or hide puts the open property back', async () => {
    await mount(FIXTURE);
    const cancel = (e: Event) => e.preventDefault();
    el().addEventListener('show', cancel);
    el().open = true;
    await settle();
    expect([el().open, isOpen()]).toEqual([false, false]);
    el().removeEventListener('show', cancel);
    el().open = true;
    await settle();
    el().addEventListener('hide', cancel);
    el().open = false;
    await settle();
    expect([el().open, isOpen()]).toEqual([true, true]);
  });

  it('shows again when it is closed then opened at once', async () => {
    await mount(FIXTURE);
    el().open = true;
    await settle();
    el().hide();
    await el().updateComplete;
    el().show();
    await settle();
    expect([el().open, isOpen()]).toEqual([true, true]);
  });

  it.each(['hide()', 'open = false'])(
    '%s returns focus from the menu to the trigger (WCAG 2.4.3 / RGAA 12.8)',
    async (way: string) => {
      await mount(FIXTURE);
      await openByKey();
      if (way === 'hide()') el().hide();
      else el().open = false;
      await settle();
      expect(focused()).toBe('trigger');
    },
  );

  it('focus stays on the item when the app cancels the hide of Escape', async () => {
    await mount(FIXTURE);
    el().addEventListener('hide', (e) => e.preventDefault());
    await openByKey();
    await press('{Escape}');
    expect(isOpen()).toBe(true);
    expect(focused()).toBe('copy');
  });
});

describe('The trigger', () => {
  it('a replaced trigger loses its menu-button state, the new one gets it', async () => {
    await mount(FIXTURE);
    const old = trigger();
    const next = document.createElement('button');
    next.slot = 'trigger';
    next.textContent = 'New';
    old.replaceWith(next);
    await settle();
    expect(old.hasAttribute('aria-haspopup')).toBe(false);
    expect(old.hasAttribute('aria-expanded')).toBe(false);
    expect(next.getAttribute('aria-haspopup')).toBe('menu');
  });
});

describe('Inside another element', () => {
  it('a trigger and items slotted through a wrapper work as direct ones', async () => {
    await mount('<div id="wrapper"></div>');
    const wrapper = byId('wrapper');
    wrapper.innerHTML = `
      <button id="trigger" slot="opener">Menu</button>
      <l-dropdown-item id="copy">Copy</l-dropdown-item>
      <l-dropdown-item id="cut">Cut</l-dropdown-item>`;
    const root = wrapper.attachShadow({ mode: 'open' });
    root.innerHTML = `
      <l-dropdown ${FAST}><slot name="opener" slot="trigger"></slot><slot></slot></l-dropdown>`;
    await settle();
    expect(trigger().getAttribute('aria-haspopup')).toBe('menu');
    await userEvent.tab();
    await press('{Enter}');
    expect(focused()).toBe('copy');
    await press('{ArrowDown}');
    expect(focused()).toBe('cut');
    await press('{Escape}');
    expect(focused()).toBe('trigger');
  });

  it('keeps focus in the menu when another row is hovered (WCAG 2.4.3 / RGAA 12.8)', async () => {
    await mount('<div id="wrapper"></div>');
    const root = byId('wrapper').attachShadow({ mode: 'open' });
    root.innerHTML = SUBMENU_FIXTURE;
    await settle();
    await userEvent.tab();
    await press('{Enter}');
    await press('{ArrowRight}');
    expect(focused()).toBe('design');
    // From elsewhere: the pointer may already rest where the row opened.
    await userEvent.hover(root.querySelector('#trigger'));
    await userEvent.hover(row('Rename'));
    await expect.poll(focused).toBe('rename');
  });
});

describe('Accessibility', () => {
  describe('Roles and accessible names', () => {
    it('names the menu from the trigger’s aria-labelledby (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(
        `<span id="label">Row actions</span>${FIXTURE.replace('slot="trigger"', 'slot="trigger" aria-labelledby="label"')}`,
      );
      await openByClick();
      expect(page.getByRole('menu', { name: 'Row actions' }).elements()).toHaveLength(1);
    });

    it('names the menu after a trigger renamed since (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(FIXTURE);
      trigger().textContent = 'Edit';
      await openByClick();
      expect(page.getByRole('menu', { name: 'Edit' }).elements()).toHaveLength(1);
    });
  });

  describe('Keyboard interaction (APG menu)', () => {
    it('a letter goes through the items that start with it (WCAG 2.1.1 / RGAA 7.3)', async () => {
      await mount(FIXTURE);
      await openByKey();
      await press('c');
      expect(focused()).toBe('cut');
      await press('c');
      expect(focused()).toBe('copy');
    });

    it('Space goes on with a name being typed, then activates (WCAG 2.1.1 / RGAA 7.3)', async () => {
      await mount(FIXTURE);
      const heard: string[] = [];
      el().addEventListener('select', (e) => heard.push(e.value));
      await openByKey();
      await press('new f');
      expect(heard).toEqual([]);
      expect(focused()).toBe('folder');
      await press(' ');
      expect(heard).toEqual(['folder']);
    });

    it('a held Enter opens the menu without choosing its first item', async () => {
      await mount(FIXTURE);
      const heard: Event[] = [];
      el().addEventListener('select', (e) => heard.push(e));
      await userEvent.tab();
      await press('{Enter>20/}');
      expect(heard).toHaveLength(0);
      expect(isOpen()).toBe(true);
    });

    it('in a right-to-left page, ArrowLeft opens a submenu and ArrowRight closes it (WCAG 2.1.1 / RGAA 7.3)', async () => {
      await mount(`<div dir="rtl" style="padding: 20px">${SUBMENU_FIXTURE}</div>`);
      await openByKey();
      await press('{ArrowRight}');
      expect(item('move').submenuOpen).toBe(false);
      await press('{ArrowLeft}');
      expect(focused()).toBe('design');
      await press('{ArrowRight}');
      expect(focused()).toBe('move');
    });
  });
});
