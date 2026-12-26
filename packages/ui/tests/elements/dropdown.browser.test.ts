import { afterEach, describe, expect, it, vi } from 'vite-plus/test';
import { page } from 'vite-plus/test/browser/context';
// The design tokens the shadow skins read (focus ring color and width…).
import '../../src/css/tokens.css';
import '../../src/elements/dropdown/index.js';
import '../../src/elements/dropdown-item/index.js';
import '../../src/elements/dropdown-group/index.js';
import '../../src/elements/divider/index.js';
import type { Dropdown } from '../../src/elements/dropdown/dropdown.js';
import { DropdownSelectEvent } from '../../src/elements/dropdown/dropdown.js';
import type { DropdownItem } from '../../src/elements/dropdown-item/dropdown-item.js';
import { deepActiveElement } from './support/a11y.js';
import { userEvent } from './support/user-event.js';
import { waitForEvent } from './support/events.js';

// These tests drive l-dropdown the way a person would — clicking the trigger,
// pressing keys, clicking items — and assert what a user (or their screen
// reader, or their CSS) observes: open state, aria-expanded, focus, selection
// events, and checkbox state. All interactions use userEvent (trusted CDP
// events) so native behaviors like popover light-dismiss are exercised.

let host: HTMLElement;

afterEach(() => host?.remove());

async function mount(html: string): Promise<HTMLElement> {
  host = document.createElement('div');
  host.innerHTML = html;
  document.body.append(host);
  await customElements.whenDefined('l-dropdown');
  await customElements.whenDefined('l-dropdown-item');
  await settle();
  return host;
}

async function settle() {
  const dd = host.querySelector<Dropdown & { updateComplete: Promise<unknown> }>('l-dropdown');
  if (dd) {
    await dd.updateComplete;
    await Promise.all(
      [...host.querySelectorAll<DropdownItem>('l-dropdown-item')].map(
        (el) => (el as DropdownItem & { updateComplete: Promise<unknown> }).updateComplete,
      ),
    );
    await dd.updateComplete;
  }
  await new Promise((r) => setTimeout(r, 0));
  await animationsSettled();
  await new Promise((r) => setTimeout(r, 0));
}

/**
 * A panel only un-pops *after* its hide animation settles, and even a zero-duration
 * animation needs a frame to finish — a frame that `updateComplete` plus one macrotask
 * may or may not cover. Awaiting the animations themselves makes what we assert on
 * committed rather than merely likely: without this `:popover-open` reads stale
 * whenever the frame lands late, which is what a loaded CI runner does.
 *
 * `document.getAnimations()` does not reach into shadow roots, so collect from each
 * panel directly. A cancelled animation rejects `finished`, and cancelled still means
 * "no longer in flight" — which is all we are waiting for.
 */
async function animationsSettled() {
  const panels: HTMLElement[] = [];
  for (const owner of [
    host.querySelector('l-dropdown'),
    ...host.querySelectorAll('l-dropdown-item'),
  ]) {
    panels.push(...(owner?.shadowRoot?.querySelectorAll<HTMLElement>('[popover]') ?? []));
  }

  await Promise.all(
    panels.flatMap((p) => p.getAnimations()).map((a) => a.finished.catch(() => undefined)),
  );
}

/** Wait for rAF + macrotask — gives the element time to schedule initial focus after keyboard open. */
async function animFrame() {
  await new Promise((r) => requestAnimationFrame(r));
  await new Promise((r) => setTimeout(r, 0));
}

/**
 * Click to open, Escape to close (focus returns to trigger), then press a key.
 * This is the reliable user-driven way to get trigger focus before keyboard tests:
 * the Escape handler restores focus to the trigger so we get deterministic focus placement.
 */
async function openViaKey(key: string): Promise<void> {
  const shown = waitForEvent(el(), 'after-show');
  await userEvent.click(menuTrigger());
  await shown;
  await settle();
  const hidden = waitForEvent(el(), 'after-hide');
  await userEvent.keyboard('{Escape}');
  await hidden;
  await settle();
  // Trigger now has focus from the Escape handler — press the opening key
  const shown2 = waitForEvent(el(), 'after-show');
  await userEvent.keyboard(key);
  await shown2;
  await animFrame();
}

const el = () => host.querySelector<Dropdown>('l-dropdown')!;
const item = (id: string) => host.querySelector<DropdownItem>(`#${id}`)!;
const panel = () => el().shadowRoot!.querySelector<HTMLElement>('[popover]')!;
const trigger = () => el().querySelector<HTMLElement>('[slot="trigger"]')!;
const isOpen = () => panel().matches(':popover-open');

// Locator helpers (pierce shadow DOM via Playwright engine)
const menuTrigger = () => page.getByRole('button', { name: 'Menu' });
const menuItem = (name: string) => page.getByRole('menuitem', { name, disabled: false });
const disabledMenuItem = (name: string) => page.getByRole('menuitem', { name, disabled: true });
const checkboxItem = (name: string) => page.getByRole('menuitemcheckbox', { name });
const radioItem = (name: string, opts: { checked?: boolean } = {}) =>
  page.getByRole('menuitemradio', { name, exact: true, ...opts });

const FIXTURE = `
  <l-dropdown style="--show-duration: 0; --hide-duration: 0">
    <button slot="trigger">Menu</button>
    <l-dropdown-item id="apple">Apple</l-dropdown-item>
    <l-dropdown-item id="banana">Banana</l-dropdown-item>
    <l-dropdown-item id="cherry" disabled>Cherry</l-dropdown-item>
    <l-dropdown-item id="check" type="checkbox">Notifications</l-dropdown-item>
  </l-dropdown>
`;

/** Adds a click target outside the menu, for the light-dismiss paths. */
const OUTSIDE_FIXTURE = `
  <button id="elsewhere">Elsewhere</button>
  ${FIXTURE}
`;

// ---------------------------------------------------------------------------
// Opening and closing the menu
// ---------------------------------------------------------------------------

describe('Opening and closing the menu', () => {
  it('fires no hide events on mount — a menu that was never opened has not closed', async () => {
    host = document.createElement('div');
    host.innerHTML = FIXTURE;
    const seen: string[] = [];
    for (const type of ['hide', 'after-hide']) {
      el().addEventListener(type, () => seen.push(type));
    }
    document.body.append(host);
    await settle();
    // The close path awaits the hide animation — give it time to run out.
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(seen).toEqual([]);
  });

  it('opens when the trigger is clicked and marks aria-expanded on the trigger', async () => {
    await mount(FIXTURE);
    const ready = waitForEvent(el(), 'after-show');
    await userEvent.click(menuTrigger());
    await ready;
    await settle();
    expect(isOpen()).toBe(true);
    expect(trigger().getAttribute('aria-expanded')).toBe('true');
  });

  it('reads a --show-duration written in seconds as a CSS time', async () => {
    await mount(FIXTURE.replace('--show-duration: 0', '--show-duration: 0.3s'));
    const ready = waitForEvent(el(), 'after-show');
    await userEvent.click(menuTrigger());
    await ready;
    const timing = panel().getAnimations()[0]?.effect?.getTiming();
    expect(timing?.duration).toBe(300);
  });

  it('closes on a second trigger click and clears aria-expanded', async () => {
    await mount(FIXTURE);
    const ready = waitForEvent(el(), 'after-show');
    await userEvent.click(menuTrigger());
    await ready;
    await settle();
    const hidden = waitForEvent(el(), 'after-hide');
    await userEvent.click(menuTrigger());
    await hidden;
    await settle();
    expect(isOpen()).toBe(false);
    expect(trigger().getAttribute('aria-expanded')).toBe('false');
  });

  it('closes on a trigger click while focus is on one of its items', async () => {
    await mount(FIXTURE);
    await openViaKey('{ArrowDown}');
    const seen: string[] = [];
    for (const type of ['show', 'hide']) el().addEventListener(type, () => seen.push(type));
    const hidden = waitForEvent(el(), 'after-hide');
    await userEvent.click(menuTrigger());
    await hidden;
    await settle();
    expect(seen).toEqual(['hide']);
    expect(el().open).toBe(false);
    expect(isOpen()).toBe(false);
  });

  it('emits hide once per click outside while focus is in the menu, canceled or not', async () => {
    await mount(OUTSIDE_FIXTURE);
    await openViaKey('{ArrowDown}');
    const seen: string[] = [];
    el().addEventListener('hide', (e) => {
      seen.push('hide');
      e.preventDefault();
    });
    await userEvent.click(page.getByRole('button', { name: 'Elsewhere' }));
    await settle();
    expect(seen).toEqual(['hide']);
    expect(el().open).toBe(true);
    expect(isOpen()).toBe(true);
  });

  it('emits hide before after-hide when a click outside dismisses the menu', async () => {
    await mount(OUTSIDE_FIXTURE);
    const ready = waitForEvent(el(), 'after-show');
    await userEvent.click(menuTrigger());
    await ready;
    await settle();

    const seen: string[] = [];
    el().addEventListener('hide', () => seen.push('hide'));
    el().addEventListener('after-hide', () => seen.push('after-hide'));
    await userEvent.click(page.getByRole('button', { name: 'Elsewhere' }));
    await settle();

    // A consumer syncing state on `hide` must not be left behind by the
    // light-dismiss path, which the platform closes on its own.
    expect(seen).toEqual(['hide', 'after-hide']);
    expect(el().open).toBe(false);
    expect(isOpen()).toBe(false);
  });

  it('respects a canceled hide and stays open when clicked outside', async () => {
    await mount(OUTSIDE_FIXTURE);
    const ready = waitForEvent(el(), 'after-show');
    await userEvent.click(menuTrigger());
    await ready;
    await settle();

    el().addEventListener('hide', (e) => e.preventDefault());
    await userEvent.click(page.getByRole('button', { name: 'Elsewhere' }));
    await settle();

    expect(el().open).toBe(true);
    expect(isOpen()).toBe(true);
  });

  it('emits hide once per trigger click, canceled or not', async () => {
    await mount(FIXTURE);
    const ready = waitForEvent(el(), 'after-show');
    await userEvent.click(menuTrigger());
    await ready;
    await settle();

    const seen: string[] = [];
    el().addEventListener('hide', (e) => {
      seen.push('hide');
      e.preventDefault();
    });
    // The pointerdown light-dismisses the panel and the click that follows would
    // close it a second time — one gesture still owes the consumer one event.
    await userEvent.click(menuTrigger());
    await settle();

    expect(seen).toEqual(['hide']);
    expect(el().open).toBe(true);
    expect(isOpen()).toBe(true);
  });

  it('respects a canceled show event and stays closed', async () => {
    await mount(FIXTURE);
    el().addEventListener('show', (e) => e.preventDefault(), { once: true });
    el().show();
    await settle();
    expect(el().open).toBe(false);
    expect(isOpen()).toBe(false);
  });

  it('ignores trigger clicks when disabled', async () => {
    await mount(`
      <l-dropdown disabled style="--show-duration: 0; --hide-duration: 0">
        <button slot="trigger">Menu</button>
        <l-dropdown-item id="apple">Apple</l-dropdown-item>
      </l-dropdown>
    `);
    await userEvent.click(menuTrigger());
    await settle();
    expect(el().open).toBe(false);
    expect(isOpen()).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// Keyboard navigation
// ---------------------------------------------------------------------------

describe('A keyboard user can navigate the menu', () => {
  it('opens on ArrowDown and focuses the first enabled item', async () => {
    await mount(FIXTURE);
    await openViaKey('{ArrowDown}');
    expect(isOpen()).toBe(true);
    expect(item('apple').shadowRoot!.activeElement).not.toBeNull();
  });

  it('opens on ArrowUp and focuses the last enabled item (skipping disabled)', async () => {
    await mount(FIXTURE);
    await openViaKey('{ArrowUp}');
    expect(isOpen()).toBe(true);
    // "Notifications" (type="checkbox") is the last enabled item; "Cherry" is disabled
    expect(item('check').shadowRoot!.activeElement).not.toBeNull();
  });

  it('moves focus from Apple to Banana with ArrowDown', async () => {
    await mount(FIXTURE);
    await openViaKey('{ArrowDown}');
    // At Apple — press ArrowDown to move to Banana
    await userEvent.keyboard('{ArrowDown}');
    await settle();
    expect(item('banana').shadowRoot!.activeElement).not.toBeNull();
  });

  it('skips disabled Cherry when arrowing down from Banana and reaches Notifications', async () => {
    await mount(FIXTURE);
    await openViaKey('{ArrowDown}');
    // At Apple — ArrowDown twice: Apple→Banana, Banana→Notifications (skips Cherry)
    await userEvent.keyboard('{ArrowDown}');
    await settle();
    expect(item('banana').shadowRoot!.activeElement).not.toBeNull();
    await userEvent.keyboard('{ArrowDown}');
    await settle();
    expect(item('check').shadowRoot!.activeElement).not.toBeNull();
  });

  it('wraps from the last enabled item back to Apple with ArrowDown', async () => {
    await mount(FIXTURE);
    await openViaKey('{ArrowDown}');
    await userEvent.keyboard('{ArrowDown}'); // Apple→Banana
    await settle();
    await userEvent.keyboard('{ArrowDown}'); // Banana→Notifications
    await settle();
    // Wrap back to Apple
    await userEvent.keyboard('{ArrowDown}');
    await settle();
    expect(item('apple').shadowRoot!.activeElement).not.toBeNull();
  });

  it('jumps to the first enabled item with Home and the last with End', async () => {
    await mount(FIXTURE);
    await openViaKey('{ArrowUp}');
    // At Notifications (last) — Home → Apple
    await userEvent.keyboard('{Home}');
    await settle();
    expect(item('apple').shadowRoot!.activeElement).not.toBeNull();
    // End → Notifications
    await userEvent.keyboard('{End}');
    await settle();
    expect(item('check').shadowRoot!.activeElement).not.toBeNull();
  });
});

// ---------------------------------------------------------------------------
// Typeahead
// ---------------------------------------------------------------------------

describe('Typing jumps to a matching item', () => {
  it('pressing "b" while open focuses Banana', async () => {
    await mount(FIXTURE);
    await openViaKey('{ArrowDown}');
    await userEvent.keyboard('b');
    await settle();
    expect(item('banana').shadowRoot!.activeElement).not.toBeNull();
  });

  it('typing "no" within 500 ms focuses Notifications', async () => {
    await mount(FIXTURE);
    await openViaKey('{ArrowDown}');
    await userEvent.keyboard('no');
    await settle();
    expect(item('check').shadowRoot!.activeElement).not.toBeNull();
  });
});

// ---------------------------------------------------------------------------
// Selecting items
// ---------------------------------------------------------------------------

describe('Selecting items', () => {
  it('clicking a normal item fires select with the item in detail and closes the menu', async () => {
    await mount(FIXTURE);
    const shown = waitForEvent(el(), 'after-show');
    await userEvent.click(menuTrigger());
    await shown;
    await settle();

    let selectedItem: DropdownItem | null = null;
    el().addEventListener('select', (e: Event) => {
      selectedItem = (e as DropdownSelectEvent).item;
    });

    const hidden = waitForEvent(el(), 'after-hide');
    await userEvent.click(menuItem('Apple'));
    await hidden;
    await settle();

    expect(selectedItem).toBe(item('apple'));
    expect(isOpen()).toBe(false);
    expect(document.activeElement).toBe(trigger());
  });

  it('pressing Enter on a focused item selects it and closes the menu', async () => {
    await mount(FIXTURE);
    await openViaKey('{ArrowDown}');
    // At Apple — navigate to Banana
    await userEvent.keyboard('{ArrowDown}');
    await settle();
    expect(item('banana').shadowRoot!.activeElement).not.toBeNull();

    let selectedItem: DropdownItem | null = null;
    el().addEventListener('select', (e: Event) => {
      selectedItem = (e as DropdownSelectEvent).item;
    });

    const hidden = waitForEvent(el(), 'after-hide');
    await userEvent.keyboard('{Enter}');
    await hidden;
    await settle();

    expect(selectedItem).toBe(item('banana'));
    expect(isOpen()).toBe(false);
  });

  it('clicking a checkbox item toggles checked, fires select, and keeps the menu open', async () => {
    await mount(FIXTURE);
    const shown = waitForEvent(el(), 'after-show');
    await userEvent.click(menuTrigger());
    await shown;
    await settle();

    let selectedItem: DropdownItem | null = null;
    el().addEventListener('select', (e: Event) => {
      selectedItem = (e as DropdownSelectEvent).item;
    });

    await userEvent.click(checkboxItem('Notifications'));
    await settle();

    expect(selectedItem).toBe(item('check'));
    expect(item('check').checked).toBe(true);
    expect(isOpen()).toBe(true);
  });

  it('Space toggles a focused checkbox item and keeps the menu open; Enter toggles it and closes the menu (APG)', async () => {
    await mount(FIXTURE);
    // ArrowUp opens on the last enabled item: Notifications
    await openViaKey('{ArrowUp}');
    expect(item('check').shadowRoot!.activeElement).not.toBeNull();

    await userEvent.keyboard(' ');
    await settle();
    expect(item('check').checked).toBe(true);
    expect(isOpen()).toBe(true);

    const hidden = waitForEvent(el(), 'after-hide');
    await userEvent.keyboard('{Enter}');
    await hidden;
    await settle();
    expect(item('check').checked).toBe(false);
    expect(isOpen()).toBe(false);
    expect(document.activeElement).toBe(trigger());
  });

  it('a programmatic click dispatched on the item host still fires select', async () => {
    // A real pointer lands on the inner `.item` row, so its composed path
    // includes the row. A synthetic click — item.click(), a dispatched
    // MouseEvent, or a testing tool whose hit-test resolves to the host — has
    // a path that reaches only the host, not the row. Selection must still fire
    // for such programmatic activation; only hits inside an item's own submenu
    // panel are ignored (covered in the Submenus suite).
    await mount(FIXTURE);
    const shown = waitForEvent(el(), 'after-show');
    await userEvent.click(menuTrigger());
    await shown;
    await settle();

    let selectedItem: DropdownItem | null = null;
    el().addEventListener('select', (e: Event) => {
      selectedItem = (e as DropdownSelectEvent).item;
    });

    const hidden = waitForEvent(el(), 'after-hide');
    item('apple').click();
    await hidden;
    await settle();

    expect(selectedItem).toBe(item('apple'));
    expect(isOpen()).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// Radio items
// ---------------------------------------------------------------------------

/** Two radio groups split by a divider: a group ends at a separator or a `l-dropdown-group`. */
const RADIO_FIXTURE = `
  <l-dropdown style="--show-duration: 0; --hide-duration: 0">
    <button slot="trigger">Menu</button>
    <l-dropdown-item id="name" type="radio" value="name" checked>Name</l-dropdown-item>
    <l-dropdown-item id="date" type="radio" value="date">Date</l-dropdown-item>
    <l-dropdown-item id="size" type="radio" value="size">Size</l-dropdown-item>
    <l-divider></l-divider>
    <l-dropdown-item id="asc" type="radio" value="asc" checked>Ascending</l-dropdown-item>
    <l-dropdown-item id="desc" type="radio" value="desc">Descending</l-dropdown-item>
  </l-dropdown>
`;

async function openByClick() {
  const shown = waitForEvent(el(), 'after-show');
  await userEvent.click(menuTrigger());
  await shown;
  await settle();
}

/** The checked radio items, by accessible name — what a screen reader reports. */
function checkedRadios(): string[] {
  return ['Name', 'Date', 'Size', 'Ascending', 'Descending'].filter(
    (name) => radioItem(name, { checked: true }).elements().length === 1,
  );
}

describe('Radio items', () => {
  it('exposes each radio item as menuitemradio with its checked state (WCAG 4.1.2 / RGAA 7.1)', async () => {
    await mount(RADIO_FIXTURE);
    await openByClick();

    expect(radioItem('Name', { checked: true }).elements()).toHaveLength(1);
    expect(radioItem('Date', { checked: false }).elements()).toHaveLength(1);
    expect(radioItem('Size', { checked: false }).elements()).toHaveLength(1);
    expect(checkedRadios()).toEqual(['Name', 'Ascending']);
  });

  it('clicking a radio item checks it, unchecks the rest of its group only, fires select, and keeps the menu open', async () => {
    await mount(RADIO_FIXTURE);
    await openByClick();

    let selectedItem: DropdownItem | null = null;
    el().addEventListener('select', (e: Event) => {
      selectedItem = (e as DropdownSelectEvent).item;
    });

    await userEvent.click(radioItem('Date'));
    await settle();

    expect(selectedItem).toBe(item('date'));
    // The other group, past the divider, keeps its own choice.
    expect(checkedRadios()).toEqual(['Date', 'Ascending']);
    expect(isOpen()).toBe(true);

    await userEvent.click(radioItem('Descending'));
    await settle();
    expect(checkedRadios()).toEqual(['Date', 'Descending']);
  });

  it('Space on a focused radio item checks it, unchecks the rest of its group, and keeps the menu open', async () => {
    await mount(RADIO_FIXTURE);
    await openViaKey('{ArrowDown}');
    // At Name — move to Date
    await userEvent.keyboard('{ArrowDown}');
    await settle();
    expect(item('date').shadowRoot!.activeElement).not.toBeNull();

    await userEvent.keyboard(' ');
    await settle();
    expect(checkedRadios()).toEqual(['Date', 'Ascending']);
    expect(isOpen()).toBe(true);
  });

  it('Enter on a focused radio item checks it and closes the menu (APG)', async () => {
    await mount(RADIO_FIXTURE);
    await openViaKey('{ArrowDown}');
    // At Name — move to Size
    await userEvent.keyboard('{ArrowDown}');
    await userEvent.keyboard('{ArrowDown}');
    await settle();

    const hidden = waitForEvent(el(), 'after-hide');
    await userEvent.keyboard('{Enter}');
    await hidden;
    await settle();

    expect(isOpen()).toBe(false);
    expect(document.activeElement).toBe(trigger());
    expect(item('size').checked).toBe(true);
    expect(item('name').checked).toBe(false);
  });

  it('the select listener already sees a single checked item in the group', async () => {
    await mount(RADIO_FIXTURE);
    await openByClick();

    let checkedInListener: string[] = [];
    el().addEventListener('select', () => {
      checkedInListener = [...host.querySelectorAll<DropdownItem>('l-dropdown-item')]
        .filter((i) => i.checked)
        .map((i) => i.value);
    });

    await userEvent.click(radioItem('Date'));
    await settle();

    expect(checkedInListener).toEqual(['date', 'asc']);
  });

  it('selecting the checked radio item again keeps it checked and still fires select', async () => {
    await mount(RADIO_FIXTURE);
    await openByClick();

    let selectCount = 0;
    el().addEventListener('select', () => selectCount++);

    await userEvent.click(radioItem('Name'));
    await settle();

    expect(selectCount).toBe(1);
    expect(checkedRadios()).toEqual(['Name', 'Ascending']);
  });

  it('checking a radio item programmatically unchecks the rest of its group at once', async () => {
    await mount(RADIO_FIXTURE);

    item('size').checked = true;
    expect(item('name').checked).toBe(false);
    await settle();

    expect(item('size').hasAttribute('checked')).toBe(true);
    expect(item('name').hasAttribute('checked')).toBe(false);
    expect(item('asc').checked).toBe(true);
  });

  it('the last radio checked wins, in markup and in a script', async () => {
    await mount(`
      <l-dropdown style="--show-duration: 0; --hide-duration: 0">
        <button slot="trigger">Menu</button>
        <l-dropdown-item id="a" checked type="radio">A</l-dropdown-item>
        <l-dropdown-item id="b" type="radio" checked>B</l-dropdown-item>
        <l-dropdown-item id="c" type="radio">C</l-dropdown-item>
      </l-dropdown>
    `);
    expect([item('a').checked, item('b').checked, item('c').checked]).toEqual([false, true, false]);

    item('a').checked = true;
    item('c').checked = true;
    await settle();
    expect([item('a').checked, item('b').checked, item('c').checked]).toEqual([false, false, true]);
  });

  it('removing the separator between two groups leaves one checked radio in the merged group', async () => {
    await mount(RADIO_FIXTURE);
    host.querySelector('l-divider')!.remove();
    await settle();
    expect([item('name').checked, item('asc').checked]).toEqual([false, true]);
  });

  it('honours check-placement="end": the check moves to the trailing edge and the prefix shows', async () => {
    await mount(`
      <l-dropdown style="--show-duration: 0; --hide-duration: 0">
        <button slot="trigger">Menu</button>
        <l-dropdown-item id="dark" type="radio" check-placement="end" checked>
          <span slot="prefix">*</span>Dark
        </l-dropdown-item>
      </l-dropdown>
    `);
    const row = item('dark').shadowRoot!.querySelector('.item')!;
    const children = [...row.children];
    const check = row.querySelector('.check')!;
    expect(check).not.toBeNull();
    expect(row.querySelector('slot[name="prefix"]')).not.toBeNull();
    expect(children.indexOf(check)).toBeGreaterThan(children.indexOf(row.querySelector('.label')!));
  });

  it('a submenu holds its own radio group, apart from the root level', async () => {
    await mount(`
      <l-dropdown style="--show-duration: 0; --hide-duration: 0">
        <button slot="trigger">Menu</button>
        <l-dropdown-item id="small" type="radio" checked>Small</l-dropdown-item>
        <l-dropdown-item id="more">
          More
          <l-dropdown-item id="large" slot="submenu" type="radio" checked>Large</l-dropdown-item>
          <l-dropdown-item id="huge" slot="submenu" type="radio">Huge</l-dropdown-item>
        </l-dropdown-item>
      </l-dropdown>
    `);

    item('huge').checked = true;
    await settle();

    expect(item('large').checked).toBe(false);
    expect(item('small').checked).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// Groups of items
// ---------------------------------------------------------------------------

/** Two named groups between two loose items, with no separator anywhere. */
const GROUP_FIXTURE = `
  <l-dropdown style="--show-duration: 0; --hide-duration: 0">
    <button slot="trigger">Menu</button>
    <l-dropdown-item id="rename">Rename</l-dropdown-item>
    <l-dropdown-group label="Layout">
      <l-dropdown-item id="compact" type="radio" checked>Compact</l-dropdown-item>
      <l-dropdown-item id="comfortable" type="radio">Comfortable</l-dropdown-item>
    </l-dropdown-group>
    <l-dropdown-group label="Sort by">
      <l-dropdown-item id="name" type="radio" checked>Name</l-dropdown-item>
      <l-dropdown-item id="date" type="radio" disabled>Date</l-dropdown-item>
      <l-dropdown-item id="size" type="radio">Size</l-dropdown-item>
    </l-dropdown-group>
    <l-dropdown-item id="delete">Delete</l-dropdown-item>
  </l-dropdown>
`;

/** A submenu whose items are split into two named groups. */
const GROUPED_SUBMENU_FIXTURE = `
  <l-dropdown style="--show-duration: 0; --hide-duration: 0">
    <button slot="trigger">Menu</button>
    <l-dropdown-item id="export">
      Export
      <l-dropdown-group slot="submenu" label="Images">
        <l-dropdown-item id="png">PNG</l-dropdown-item>
        <l-dropdown-item id="svg">SVG</l-dropdown-item>
      </l-dropdown-group>
      <l-dropdown-group slot="submenu" label="Documents">
        <l-dropdown-item id="pdf">PDF</l-dropdown-item>
      </l-dropdown-group>
    </l-dropdown-item>
    <l-dropdown-item id="share">Share</l-dropdown-item>
  </l-dropdown>
`;

/** Whether the row of the item `id` holds focus. */
const hasFocus = (id: string) => item(id).shadowRoot!.activeElement !== null;

describe('Groups of items', () => {
  it('each group is its own radio group, with no separator between them', async () => {
    await mount(GROUP_FIXTURE);
    await openByClick();

    await userEvent.click(radioItem('Size'));
    await settle();

    expect(item('size').checked).toBe(true);
    expect(item('name').checked).toBe(false);
    expect(item('compact').checked).toBe(true);
  });

  it('clicking an item inside a group selects it', async () => {
    await mount(GROUP_FIXTURE);
    await openByClick();

    let selectedItem: DropdownItem | null = null;
    el().addEventListener('select', (e: Event) => {
      selectedItem = (e as DropdownSelectEvent).item;
    });
    await userEvent.click(radioItem('Comfortable'));
    await settle();

    expect(selectedItem).toBe(item('comfortable'));
  });

  it('typing jumps to a matching item in another group', async () => {
    await mount(GROUP_FIXTURE);
    await openViaKey('{ArrowDown}');
    await userEvent.keyboard('s');
    await settle();
    expect(hasFocus('size')).toBe(true);
  });

  it('a submenu made of groups opens on its first item, and ArrowLeft returns to its parent', async () => {
    await mount(GROUPED_SUBMENU_FIXTURE);
    await openViaKey('{ArrowDown}');
    await userEvent.keyboard('{ArrowRight}');
    await settle();
    expect(isSubmenuOpen('export')).toBe(true);
    expect(hasFocus('png')).toBe(true);

    // PNG → SVG → PDF, across the two groups, then wrap back to PNG.
    await userEvent.keyboard('{ArrowDown}');
    await userEvent.keyboard('{ArrowDown}');
    await settle();
    expect(hasFocus('pdf')).toBe(true);
    await userEvent.keyboard('{ArrowDown}');
    await settle();
    expect(hasFocus('png')).toBe(true);

    await userEvent.keyboard('{ArrowLeft}');
    await settle();
    expect(isSubmenuOpen('export')).toBe(false);
    expect(hasFocus('export')).toBe(true);
  });

  it('a submenu whose group is filled after it is shown opens on the new items', async () => {
    await mount(`
      <l-dropdown style="--show-duration: 0; --hide-duration: 0">
        <button slot="trigger">Menu</button>
        <l-dropdown-item id="export">
          Export
          <l-dropdown-group id="formats" slot="submenu" label="Formats"></l-dropdown-group>
        </l-dropdown-item>
        <l-dropdown-item id="share">Share</l-dropdown-item>
      </l-dropdown>
    `);
    const png = document.createElement('l-dropdown-item');
    png.id = 'png';
    png.textContent = 'PNG';
    document.getElementById('formats')!.append(png);
    await settle();

    await openViaKey('{ArrowDown}');
    await userEvent.keyboard('{ArrowRight}');
    await settle();
    expect(isSubmenuOpen('export')).toBe(true);
    expect(hasFocus('png')).toBe(true);
  });

  it('a checked radio added to a group leaves one checked radio in it', async () => {
    await mount(GROUP_FIXTURE);
    const cozy = document.createElement('l-dropdown-item');
    cozy.id = 'cozy';
    cozy.setAttribute('type', 'radio');
    cozy.setAttribute('checked', '');
    cozy.textContent = 'Cozy';
    item('comfortable').after(cozy);
    await settle();

    expect(item('cozy').checked).toBe(true);
    expect(item('compact').checked).toBe(false);
  });

  it('names the groups of a submenu', async () => {
    await mount(GROUPED_SUBMENU_FIXTURE);
    await openViaKey('{ArrowDown}');
    await userEvent.keyboard('{ArrowRight}');
    await settle();
    expect(page.getByRole('group', { name: 'Images' }).elements()).toHaveLength(1);
    expect(page.getByRole('group', { name: 'Documents' }).elements()).toHaveLength(1);
  });
});

// ---------------------------------------------------------------------------
// Light dismiss
// ---------------------------------------------------------------------------

describe('Clicking outside closes the menu', () => {
  it('native light-dismiss syncs open to false and clears aria-expanded', async () => {
    await mount(`
      <l-dropdown style="--show-duration: 0; --hide-duration: 0">
        <button slot="trigger">Menu</button>
        <l-dropdown-item id="apple">Apple</l-dropdown-item>
        <l-dropdown-item id="banana">Banana</l-dropdown-item>
        <l-dropdown-item id="cherry" disabled>Cherry</l-dropdown-item>
        <l-dropdown-item id="check" type="checkbox">Notifications</l-dropdown-item>
      </l-dropdown>
      <button id="outside">Outside</button>
    `);
    const shown = waitForEvent(el(), 'after-show');
    await userEvent.click(menuTrigger());
    await shown;
    await settle();
    expect(isOpen()).toBe(true);

    // A real userEvent.click on an element outside the popover triggers
    // native popover="auto" light-dismiss (trusted pointer event pathway).
    await userEvent.click(page.getByRole('button', { name: 'Outside' }));
    await new Promise((r) => setTimeout(r, 50));
    await settle();

    expect(el().open).toBe(false);
    expect(trigger().getAttribute('aria-expanded')).toBe('false');
  });
});

// ---------------------------------------------------------------------------
// Submenus
// ---------------------------------------------------------------------------

const SUBMENU_FIXTURE = `
  <l-dropdown style="--show-duration: 0; --hide-duration: 0">
    <button slot="trigger">Menu</button>
    <l-dropdown-item id="documents">
      Documents
      <l-dropdown-item id="pdf" slot="submenu" value="pdf">PDF</l-dropdown-item>
      <l-dropdown-item id="word" slot="submenu" value="docx">Word Document</l-dropdown-item>
      <l-dropdown-item id="formats" slot="submenu">
        More Formats
        <l-dropdown-item id="txt" slot="submenu" value="txt">Plain Text</l-dropdown-item>
      </l-dropdown-item>
    </l-dropdown-item>
    <l-dropdown-item id="rename">Rename</l-dropdown-item>
    <l-dropdown-item id="options">
      Options
      <l-dropdown-item id="compress" slot="submenu" type="checkbox" value="compress">Compress files</l-dropdown-item>
    </l-dropdown-item>
  </l-dropdown>
`;

const submenuPanel = (id: string) => item(id).shadowRoot!.querySelector<HTMLElement>('.submenu')!;
const isSubmenuOpen = (id: string) => submenuPanel(id).matches(':popover-open');

async function openMenu() {
  const shown = waitForEvent(el(), 'after-show');
  await userEvent.click(menuTrigger());
  await shown;
  await settle();
}

/**
 * Run `actions` while the 100ms hover-intent timer is held on a fake clock, then
 * flush it past the delay. A couple of CDP round-trips can outlast 100ms on a
 * loaded runner: on the real clock the timer would fire mid-sequence and the
 * race these tests pin down would never happen — they'd pass without the fix.
 */
async function withHoverTimerHeld(actions: () => Promise<void>) {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  try {
    await actions();
    vi.advanceTimersByTime(200);
  } finally {
    vi.useRealTimers();
  }
  await settle();
}

describe('Submenus', () => {
  describe('Pointer interaction', () => {
    it('clicking a parent item opens its submenu without selecting or closing the menu', async () => {
      await mount(SUBMENU_FIXTURE);
      await openMenu();

      let selected = false;
      el().addEventListener('select', () => (selected = true));

      await userEvent.click(menuItem('Documents'));
      await settle();

      expect(isOpen()).toBe(true);
      expect(isSubmenuOpen('documents')).toBe(true);
      expect(selected).toBe(false);
      // Nested items are now exposed to the user
      expect(menuItem('PDF').elements()).toHaveLength(1);
    });

    it('clicking the parent item again closes its submenu', async () => {
      await mount(SUBMENU_FIXTURE);
      await openMenu();
      await userEvent.click(menuItem('Documents'));
      await settle();
      expect(isSubmenuOpen('documents')).toBe(true);

      await userEvent.click(menuItem('Documents'));
      await settle();
      expect(isSubmenuOpen('documents')).toBe(false);
      expect(isOpen()).toBe(true);
    });

    it('a quick second click keeps the submenu closed once the hover delay has passed', async () => {
      // Moving onto the row arms the 100ms hover-intent timer. Two clicks
      // landing inside that window open then close the submenu — the timer
      // must not fire afterwards and reopen it behind the user's back.
      await mount(SUBMENU_FIXTURE);
      await openMenu();
      await withHoverTimerHeld(async () => {
        await userEvent.click(menuItem('Documents'));
        await userEvent.click(menuItem('Documents'));
      });
      expect(isSubmenuOpen('documents')).toBe(false);
      expect(isOpen()).toBe(true);
    });

    it('a pointer drifting across the row does not reopen a submenu a click just closed', async () => {
      // Crossing from one part of the row to another (here, label text to a
      // slotted icon) fires pointerout/pointerover without leaving the item.
      // That must not read as a fresh hover and re-arm the timer.
      await mount(`
        <l-dropdown style="--show-duration: 0; --hide-duration: 0">
          <button slot="trigger">Menu</button>
          <l-dropdown-item id="documents">
            <span aria-hidden="true">★</span>
            <span>Documents</span>
            <l-dropdown-item slot="submenu">PDF</l-dropdown-item>
          </l-dropdown-item>
        </l-dropdown>
      `);
      await openMenu();
      const label = page.getByText('Documents', { exact: true });
      const icon = page.getByText('★');

      await withHoverTimerHeld(async () => {
        await userEvent.click(label);
        await userEvent.click(label);
        await userEvent.hover(icon);
      });
      expect(isSubmenuOpen('documents')).toBe(false);
      expect(isOpen()).toBe(true);
    });

    it('clicking the submenu panel padding does not select the parent item', async () => {
      // A pointer landing on the open panel's own padding (not on any nested
      // row) retargets to the parent's `.submenu` div, so the composed path
      // reaches the parent item host and its submenu panel but never a `.item`
      // row. That must not read as selecting the parent — the counterpart to
      // the host-click case, locking the `path.includes(submenu)` guard branch.
      await mount(SUBMENU_FIXTURE);
      await openMenu();
      await userEvent.click(menuItem('Documents'));
      await settle();
      expect(isSubmenuOpen('documents')).toBe(true);

      let selected = false;
      el().addEventListener('select', () => (selected = true));

      submenuPanel('documents').click();
      await settle();

      expect(selected).toBe(false);
      expect(isOpen()).toBe(true);
      expect(isSubmenuOpen('documents')).toBe(true);
    });

    it('hovering a parent item opens its submenu; hovering a sibling closes it', async () => {
      await mount(SUBMENU_FIXTURE);
      await openMenu();

      await userEvent.hover(menuItem('Documents'));
      await new Promise((r) => setTimeout(r, 250));
      await settle();
      expect(isSubmenuOpen('documents')).toBe(true);

      await userEvent.hover(menuItem('Rename'));
      await new Promise((r) => setTimeout(r, 250));
      await settle();
      expect(isSubmenuOpen('documents')).toBe(false);
      expect(isOpen()).toBe(true);
    });

    it('a bare modifier press does not cancel a pending hover-open', async () => {
      // Shift, Meta and friends decide nothing on their own — unlike a real
      // key, they must leave the hover timer running.
      await mount(SUBMENU_FIXTURE);
      await openViaKey('{ArrowDown}');
      await withHoverTimerHeld(async () => {
        await userEvent.hover(menuItem('Documents'));
        await userEvent.keyboard('{Shift}');
      });
      expect(isSubmenuOpen('documents')).toBe(true);
    });

    it('keeps focus inside the menu when a hovered sibling closes the focused submenu (WCAG 2.4.3 / RGAA 12.8)', async () => {
      await mount(SUBMENU_FIXTURE);
      // Keyboard focus lands inside the Documents submenu (on PDF)…
      await openViaKey('{ArrowDown}');
      await userEvent.keyboard('{ArrowRight}');
      await settle();
      expect(item('pdf').shadowRoot!.activeElement).not.toBeNull();

      // …then the mouse hovers a sibling, collapsing the focused panel.
      await userEvent.hover(menuItem('Rename'));
      await new Promise((r) => setTimeout(r, 250));
      await settle();

      expect(isSubmenuOpen('documents')).toBe(false);
      // Focus must not have fallen to <body> — it rode to the hovered row.
      expect(deepActiveElement()).not.toBe(document.body);
      expect(deepActiveElement()).toBe(item('rename').shadowRoot!.querySelector('.item'));
    });
  });

  describe('Selection', () => {
    it('selecting a nested item fires select with that item and closes the whole menu', async () => {
      await mount(SUBMENU_FIXTURE);
      await openMenu();
      await userEvent.click(menuItem('Documents'));
      await settle();

      let selectedItem: DropdownItem | null = null;
      el().addEventListener('select', (e: Event) => {
        selectedItem = (e as DropdownSelectEvent).item;
      });

      const hidden = waitForEvent(el(), 'after-hide');
      await userEvent.click(menuItem('PDF'));
      await hidden;
      await settle();

      expect(selectedItem).toBe(item('pdf'));
      expect(isOpen()).toBe(false);
      expect(isSubmenuOpen('documents')).toBe(false);
    });

    it('a checkbox item inside a submenu toggles, fires select, and keeps menu and submenu open', async () => {
      await mount(SUBMENU_FIXTURE);
      await openMenu();
      await userEvent.click(menuItem('Options'));
      await settle();

      let selectedItem: DropdownItem | null = null;
      el().addEventListener('select', (e: Event) => {
        selectedItem = (e as DropdownSelectEvent).item;
      });

      await userEvent.click(checkboxItem('Compress files'));
      await settle();

      expect(selectedItem).toBe(item('compress'));
      expect(item('compress').checked).toBe(true);
      expect(isOpen()).toBe(true);
      expect(isSubmenuOpen('options')).toBe(true);
    });
  });

  describe('Keyboard interaction (APG menu pattern)', () => {
    it('ArrowRight on a parent item opens the submenu and moves focus to its first item (WCAG 2.1.1 / RGAA 7.3)', async () => {
      await mount(SUBMENU_FIXTURE);
      await openViaKey('{ArrowDown}');
      // Focus is on Documents — open its submenu
      await userEvent.keyboard('{ArrowRight}');
      await settle();
      expect(isSubmenuOpen('documents')).toBe(true);
      expect(item('pdf').shadowRoot!.activeElement).not.toBeNull();
    });

    it('Enter on a parent item opens the submenu instead of selecting it (WCAG 2.1.1 / RGAA 7.3)', async () => {
      await mount(SUBMENU_FIXTURE);
      await openViaKey('{ArrowDown}');

      let selected = false;
      el().addEventListener('select', () => (selected = true));

      await userEvent.keyboard('{Enter}');
      await settle();
      expect(isSubmenuOpen('documents')).toBe(true);
      expect(selected).toBe(false);
      expect(item('pdf').shadowRoot!.activeElement).not.toBeNull();
    });

    it('a submenu closed with ArrowLeft stays closed even if the pointer just moved onto its parent', async () => {
      // Resting the mouse on the parent row arms the 100ms hover-intent timer.
      // A key press inside that window is the newer decision — the timer must
      // not fire afterwards and reopen the submenu ArrowLeft just closed.
      await mount(SUBMENU_FIXTURE);
      await openViaKey('{ArrowDown}');
      await userEvent.keyboard('{ArrowRight}');
      await settle();
      expect(isSubmenuOpen('documents')).toBe(true);

      await withHoverTimerHeld(async () => {
        await userEvent.hover(menuItem('Documents'));
        await userEvent.keyboard('{ArrowLeft}');
      });
      expect(isSubmenuOpen('documents')).toBe(false);
      expect(isOpen()).toBe(true);
    });

    it('arrow keys navigate within the submenu level and wrap (WCAG 2.1.1 / RGAA 7.3)', async () => {
      await mount(SUBMENU_FIXTURE);
      await openViaKey('{ArrowDown}');
      await userEvent.keyboard('{ArrowRight}');
      await settle();
      // PDF → Word Document → More Formats → wraps to PDF
      await userEvent.keyboard('{ArrowDown}');
      await settle();
      expect(item('word').shadowRoot!.activeElement).not.toBeNull();
      await userEvent.keyboard('{ArrowDown}');
      await settle();
      expect(item('formats').shadowRoot!.activeElement).not.toBeNull();
      await userEvent.keyboard('{ArrowDown}');
      await settle();
      expect(item('pdf').shadowRoot!.activeElement).not.toBeNull();
    });

    it('ArrowRight opens a nested second-level submenu (WCAG 2.1.1 / RGAA 7.3)', async () => {
      await mount(SUBMENU_FIXTURE);
      await openViaKey('{ArrowDown}');
      await userEvent.keyboard('{ArrowRight}'); // open Documents submenu, focus PDF
      await settle();
      await userEvent.keyboard('{End}'); // jump to More Formats
      await settle();
      await userEvent.keyboard('{ArrowRight}'); // open nested submenu
      await settle();
      expect(isSubmenuOpen('formats')).toBe(true);
      expect(item('txt').shadowRoot!.activeElement).not.toBeNull();
    });

    it('ArrowLeft closes the submenu and returns focus to the parent item (WCAG 2.4.3 / RGAA 12.8)', async () => {
      await mount(SUBMENU_FIXTURE);
      await openViaKey('{ArrowDown}');
      await userEvent.keyboard('{ArrowRight}');
      await settle();
      expect(isSubmenuOpen('documents')).toBe(true);

      await userEvent.keyboard('{ArrowLeft}');
      await settle();
      expect(isSubmenuOpen('documents')).toBe(false);
      expect(item('documents').shadowRoot!.activeElement).not.toBeNull();
      expect(isOpen()).toBe(true);
    });

    it('Escape inside a submenu closes only that submenu, not the whole menu (WCAG 2.1.2 / RGAA 12.9)', async () => {
      await mount(SUBMENU_FIXTURE);
      await openViaKey('{ArrowDown}');
      await userEvent.keyboard('{ArrowRight}');
      await settle();

      await userEvent.keyboard('{Escape}');
      await settle();
      expect(isSubmenuOpen('documents')).toBe(false);
      expect(isOpen()).toBe(true);
      expect(item('documents').shadowRoot!.activeElement).not.toBeNull();
    });

    it('roving to a sibling at the same level collapses an open submenu (APG)', async () => {
      await mount(SUBMENU_FIXTURE);
      await openViaKey('{ArrowDown}'); // focus Documents (root level)
      // Open its submenu by click — focus stays on Documents, panel opens.
      await userEvent.click(menuItem('Documents'));
      await settle();
      expect(isSubmenuOpen('documents')).toBe(true);

      // ArrowDown roves to Rename → Documents' submenu must collapse.
      await userEvent.keyboard('{ArrowDown}');
      await settle();
      expect(item('rename').shadowRoot!.activeElement).not.toBeNull();
      expect(item('documents').submenuOpen).toBe(false);
      const docRow = item('documents').shadowRoot!.querySelector<HTMLElement>('.item')!;
      expect(docRow.getAttribute('aria-expanded')).toBe('false');
    });
  });

  describe('Roles and accessible names', () => {
    it('a parent item exposes aria-haspopup and reflects aria-expanded (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(SUBMENU_FIXTURE);
      await openMenu();
      const row = item('documents').shadowRoot!.querySelector<HTMLElement>('.item')!;
      expect(row.getAttribute('aria-haspopup')).toBe('menu');
      expect(row.getAttribute('aria-expanded')).toBe('false');

      await userEvent.click(menuItem('Documents'));
      await settle();
      expect(row.getAttribute('aria-expanded')).toBe('true');
    });

    it('a leaf item exposes neither aria-haspopup nor aria-expanded (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(SUBMENU_FIXTURE);
      await openMenu();
      const row = item('rename').shadowRoot!.querySelector<HTMLElement>('.item')!;
      expect(row.hasAttribute('aria-haspopup')).toBe(false);
      expect(row.hasAttribute('aria-expanded')).toBe(false);
    });

    it('a parent item points aria-controls at its submenu panel (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(SUBMENU_FIXTURE);
      await openMenu();
      const row = item('documents').shadowRoot!.querySelector<HTMLElement>('.item')!;
      const controls = row.getAttribute('aria-controls');
      expect(controls).toBeTruthy();
      const controlled = item('documents').shadowRoot!.getElementById(controls!);
      expect(controlled).toBe(submenuPanel('documents'));
    });

    it('a submenu panel takes its accessible name from the parent item (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(SUBMENU_FIXTURE);
      await openMenu();
      await userEvent.click(menuItem('Documents'));
      await settle();
      // The submenu role="menu" is named "Documents" via aria-labelledby.
      expect(page.getByRole('menu', { name: 'Documents' }).elements().length).toBeGreaterThan(0);
    });

    it('item hosts carry role="none" so the menu owns its menuitems directly (WCAG 1.3.1 / RGAA 7.1)', async () => {
      await mount(SUBMENU_FIXTURE);
      await openMenu();
      expect(item('documents').getAttribute('role')).toBe('none');
      expect(item('rename').getAttribute('role')).toBe('none');
      // The menuitem role still resolves on the inner row.
      expect(menuItem('Rename').elements()).toHaveLength(1);
    });

    it('closing the whole menu also closes any open submenu', async () => {
      await mount(SUBMENU_FIXTURE);
      await openMenu();
      await userEvent.click(menuItem('Documents'));
      await settle();
      expect(isSubmenuOpen('documents')).toBe(true);

      const hidden = waitForEvent(el(), 'after-hide');
      await userEvent.keyboard('{Escape}');
      await hidden;
      await settle();
      expect(isOpen()).toBe(false);
      expect(isSubmenuOpen('documents')).toBe(false);
    });
  });
});

// ---------------------------------------------------------------------------
// Accessibility
// ---------------------------------------------------------------------------

describe('Accessibility', () => {
  describe('Roles and accessible names', () => {
    it('exposes a button trigger with the given accessible name (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(FIXTURE);
      expect(menuTrigger().elements()).toHaveLength(1);
    });

    it('exposes the menu role once open (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(FIXTURE);
      const shown = waitForEvent(el(), 'after-show');
      await userEvent.click(menuTrigger());
      await shown;
      await settle();
      expect(page.getByRole('menu').elements()).toHaveLength(1);
    });

    it('exposes enabled items as menuitem and disabled Cherry as disabled menuitem (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(FIXTURE);
      const shown = waitForEvent(el(), 'after-show');
      await userEvent.click(menuTrigger());
      await shown;
      await settle();
      expect(menuItem('Apple').elements()).toHaveLength(1);
      expect(menuItem('Banana').elements()).toHaveLength(1);
      expect(disabledMenuItem('Cherry').elements()).toHaveLength(1);
    });

    it('exposes the checkbox item as menuitemcheckbox with aria-checked toggled on click (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(FIXTURE);
      const shown = waitForEvent(el(), 'after-show');
      await userEvent.click(menuTrigger());
      await shown;
      await settle();
      const notifEl = item('check').shadowRoot!.querySelector<HTMLElement>('.item');
      expect(notifEl?.getAttribute('role')).toBe('menuitemcheckbox');
      expect(notifEl?.getAttribute('aria-checked')).toBe('false');
      // Toggle and recheck
      await userEvent.click(checkboxItem('Notifications'));
      await settle();
      expect(notifEl?.getAttribute('aria-checked')).toBe('true');
    });

    it('marks the trigger as a menu button before any interaction (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(FIXTURE);
      expect(trigger().getAttribute('aria-haspopup')).toBe('menu');
      expect(trigger().getAttribute('aria-expanded')).toBe('false');
    });

    it('names the root menu after its trigger (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(FIXTURE);
      const shown = waitForEvent(el(), 'after-show');
      await userEvent.click(menuTrigger());
      await shown;
      await settle();
      expect(page.getByRole('menu', { name: 'Menu' }).elements()).toHaveLength(1);
    });

    it('exposes each l-dropdown-group as a group named after its label (WCAG 1.3.1 / RGAA 7.1)', async () => {
      await mount(GROUP_FIXTURE);
      await openByClick();
      const layout = page.getByRole('group', { name: 'Layout' });
      expect(layout.elements()).toHaveLength(1);
      expect(page.getByRole('group', { name: 'Sort by' }).elements()).toHaveLength(1);
      // The group holds its items, and only them.
      expect(layout.getByRole('menuitemradio').elements()).toHaveLength(2);
      expect(layout.getByRole('menuitem', { name: 'Rename' }).elements()).toHaveLength(0);
    });

    it('reads the group heading once, as its name (WCAG 1.3.1)', async () => {
      await mount(GROUP_FIXTURE);
      await openByClick();
      // The visible heading is hidden from assistive tech: the name already says it.
      const group = host.querySelector('l-dropdown-group')!;
      const heading = group.shadowRoot!.querySelector('[part="label"]')!;
      expect(heading.textContent.trim()).toBe('Layout');
      expect(heading.closest('[aria-hidden="true"]')).not.toBeNull();
    });

    it('keeps an accessible name the app gave the group (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(`
        <l-dropdown style="--show-duration: 0; --hide-duration: 0">
          <button slot="trigger">Menu</button>
          <l-dropdown-group label="Layout" aria-label="Row density">
            <l-dropdown-item>Compact</l-dropdown-item>
          </l-dropdown-group>
        </l-dropdown>
      `);
      await openByClick();
      expect(page.getByRole('group', { name: 'Row density' }).elements()).toHaveLength(1);
      expect(page.getByRole('group', { name: 'Layout' }).elements()).toHaveLength(0);
    });

    it('follows a label changed later (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(GROUP_FIXTURE);
      host.querySelector<HTMLElement & { label: string }>('l-dropdown-group')!.label = 'Density';
      await openByClick();
      expect(page.getByRole('group', { name: 'Density' }).elements()).toHaveLength(1);
      expect(page.getByRole('group', { name: 'Layout' }).elements()).toHaveLength(0);
    });

    it('reflects expanded state on the trigger button (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(FIXTURE);
      // Closed: expanded=false
      expect(page.getByRole('button', { name: 'Menu', expanded: false }).elements()).toHaveLength(
        1,
      );
      const shown = waitForEvent(el(), 'after-show');
      await userEvent.click(menuTrigger());
      await shown;
      await settle();
      // Open: expanded=true
      expect(page.getByRole('button', { name: 'Menu', expanded: true }).elements()).toHaveLength(1);
    });
  });

  describe('Keyboard interaction (APG menu button pattern)', () => {
    it('ArrowDown on trigger opens the menu and moves focus to the first item (WCAG 2.1.1 / RGAA 7.3)', async () => {
      await mount(FIXTURE);
      await openViaKey('{ArrowDown}');
      expect(isOpen()).toBe(true);
      expect(item('apple').shadowRoot!.activeElement).not.toBeNull();
    });

    it('ArrowUp on trigger opens the menu and moves focus to the last enabled item (WCAG 2.1.1 / RGAA 7.3)', async () => {
      await mount(FIXTURE);
      await openViaKey('{ArrowUp}');
      expect(isOpen()).toBe(true);
      expect(item('check').shadowRoot!.activeElement).not.toBeNull();
    });

    it('Home jumps to the first item, End jumps to the last (WCAG 2.1.1 / RGAA 7.3)', async () => {
      await mount(FIXTURE);
      await openViaKey('{ArrowUp}');
      // At Notifications (last) — Home → Apple
      await userEvent.keyboard('{Home}');
      await settle();
      expect(item('apple').shadowRoot!.activeElement).not.toBeNull();
      // End → Notifications
      await userEvent.keyboard('{End}');
      await settle();
      expect(item('check').shadowRoot!.activeElement).not.toBeNull();
    });

    it('the arrow keys run through the groups as one list, skipping disabled items (WCAG 2.1.1 / RGAA 7.3)', async () => {
      await mount(GROUP_FIXTURE);
      await openViaKey('{ArrowDown}');
      const visited = ['rename'];
      for (let i = 0; i < 5; i++) {
        await userEvent.keyboard('{ArrowDown}');
        await settle();
        visited.push(
          ['rename', 'compact', 'comfortable', 'name', 'size', 'delete'].find(hasFocus)!,
        );
      }
      expect(visited).toEqual(['rename', 'compact', 'comfortable', 'name', 'size', 'delete']);

      // Wraps back to the top, and ArrowUp walks back into the last group.
      await userEvent.keyboard('{ArrowDown}');
      await settle();
      expect(hasFocus('rename')).toBe(true);
      await userEvent.keyboard('{ArrowUp}');
      await userEvent.keyboard('{ArrowUp}');
      await settle();
      expect(hasFocus('size')).toBe(true);
    });

    it('Home, End and opening with ArrowUp reach items held in a group (WCAG 2.1.1 / RGAA 7.3)', async () => {
      await mount(`
        <l-dropdown style="--show-duration: 0; --hide-duration: 0">
          <button slot="trigger">Menu</button>
          <l-dropdown-group label="Layout">
            <l-dropdown-item id="compact">Compact</l-dropdown-item>
            <l-dropdown-item id="comfortable">Comfortable</l-dropdown-item>
          </l-dropdown-group>
          <hr />
          <l-dropdown-group label="Sort by">
            <l-dropdown-item id="name">Name</l-dropdown-item>
            <l-dropdown-item id="size">Size</l-dropdown-item>
          </l-dropdown-group>
        </l-dropdown>
      `);
      await openViaKey('{ArrowUp}');
      expect(hasFocus('size')).toBe(true);
      await userEvent.keyboard('{Home}');
      await settle();
      expect(hasFocus('compact')).toBe(true);
      await userEvent.keyboard('{End}');
      await settle();
      expect(hasFocus('size')).toBe(true);
    });

    it('Escape closes the menu and returns focus to trigger — no keyboard trap (WCAG 2.1.2 / RGAA 12.9)', async () => {
      await mount(FIXTURE);
      await openViaKey('{ArrowDown}');
      const hidden = waitForEvent(el(), 'after-hide');
      await userEvent.keyboard('{Escape}');
      await hidden;
      await settle();
      expect(isOpen()).toBe(false);
      expect(document.activeElement).toBe(trigger());
    });

    it('Escape closes a pointer-opened menu, whose focus never left the trigger (WCAG 2.1.2 / RGAA 12.9)', async () => {
      await mount(FIXTURE);
      const shown = waitForEvent(el(), 'after-show');
      await userEvent.click(menuTrigger());
      await shown;
      await settle();

      const hidden = waitForEvent(el(), 'after-hide');
      await userEvent.keyboard('{Escape}');
      await hidden;
      await settle();
      expect(isOpen()).toBe(false);
      expect(deepActiveElement()).toBe(trigger());
    });

    it('Escape still closes the menu when the page cancels the keydown (WCAG 2.1.2 / RGAA 12.9)', async () => {
      await mount(FIXTURE);
      const shown = waitForEvent(el(), 'after-show');
      await userEvent.click(menuTrigger());
      await shown;
      await settle();

      // An app-level shortcut handler that calls preventDefault() suppresses the
      // platform's own popover close request — the menu must close regardless,
      // or a keyboard user who opened it with a pointer is stuck.
      const cancelEscape = (e: KeyboardEvent) => {
        if (e.key === 'Escape') e.preventDefault();
      };
      document.addEventListener('keydown', cancelEscape);
      try {
        const hidden = waitForEvent(el(), 'after-hide');
        await userEvent.keyboard('{Escape}');
        await hidden;
        await settle();
      } finally {
        document.removeEventListener('keydown', cancelEscape);
      }
      expect(isOpen()).toBe(false);
      expect(trigger().getAttribute('aria-expanded')).toBe('false');
    });

    it('typeahead reaches a matching item by typing its initial letters (WCAG 2.1.1 / RGAA 7.3)', async () => {
      await mount(FIXTURE);
      await openViaKey('{ArrowDown}');
      await userEvent.keyboard('no');
      await settle();
      expect(item('check').shadowRoot!.activeElement).not.toBeNull();
    });

    it('Tab closes the menu and clears the trigger expanded state (WCAG 2.4.3 / RGAA 12.8)', async () => {
      await mount(FIXTURE);
      await openViaKey('{ArrowDown}');
      const hidden = waitForEvent(el(), 'after-hide');
      await userEvent.tab();
      await hidden;
      await settle();
      expect(isOpen()).toBe(false);
      expect(trigger().getAttribute('aria-expanded')).toBe('false');
    });

    it('Tab from a submenu closes the whole menu, submenu included (WCAG 2.4.3 / RGAA 12.8)', async () => {
      await mount(SUBMENU_FIXTURE);
      await openViaKey('{ArrowDown}');
      await userEvent.keyboard('{ArrowRight}');
      await settle();
      expect(isSubmenuOpen('documents')).toBe(true);

      const hidden = waitForEvent(el(), 'after-hide');
      await userEvent.tab();
      await hidden;
      await settle();
      expect(isOpen()).toBe(false);
      expect(isSubmenuOpen('documents')).toBe(false);
    });
  });

  describe('Focus management', () => {
    it('exactly one item has tabindex="0" while the menu is open (WCAG 2.4.3 / RGAA 12.8)', async () => {
      await mount(FIXTURE);
      await openViaKey('{ArrowDown}');
      const allItems = [...host.querySelectorAll<DropdownItem>('l-dropdown-item')];
      const tabbed = allItems.filter((i) => {
        const inner = i.shadowRoot!.querySelector<HTMLElement>('.item');
        return inner?.getAttribute('tabindex') === '0';
      });
      expect(tabbed).toHaveLength(1);
    });

    it('focus returns to trigger after selecting a normal item (WCAG 2.4.3 / RGAA 12.8)', async () => {
      await mount(FIXTURE);
      const shown = waitForEvent(el(), 'after-show');
      await userEvent.click(menuTrigger());
      await shown;
      await settle();
      const hidden = waitForEvent(el(), 'after-hide');
      await userEvent.click(menuItem('Apple'));
      await hidden;
      await settle();
      expect(deepActiveElement()).toBe(trigger());
    });

    describe('A key the app handles itself on an item', () => {
      const cancelKeys = () => item('apple').addEventListener('keydown', (e) => e.preventDefault());

      it('does not move the focus, select the item or jump to a typed letter', async () => {
        await mount(FIXTURE);
        await openViaKey('{ArrowDown}');
        const apple = deepActiveElement();
        let selected = 0;
        el().addEventListener('select', () => selected++);
        cancelKeys();
        await userEvent.keyboard('{ArrowDown}{End}b{Enter}');
        await settle();
        expect(deepActiveElement()).toBe(apple);
        expect(selected).toBe(0);
        expect(isOpen()).toBe(true);
      });

      it('except Escape, which still closes the menu (WCAG 2.1.2 / RGAA 12.9)', async () => {
        await mount(FIXTURE);
        await openViaKey('{ArrowDown}');
        cancelKeys();
        const hidden = waitForEvent(el(), 'after-hide');
        await userEvent.keyboard('{Escape}');
        await hidden;
        await settle();
        expect(isOpen()).toBe(false);
        expect(deepActiveElement()).toBe(trigger());
      });
    });

    describe('Controls in the header and footer slots', () => {
      // Real durations on purpose: closing on the Tab keydown only loses the
      // focus while the hide animation is still running.
      const FOOTER_FIXTURE = `
        <l-dropdown>
          <button slot="trigger">Menu</button>
          <l-dropdown-item id="apple">Apple</l-dropdown-item>
          <l-dropdown-item id="banana">Banana</l-dropdown-item>
          <div slot="footer"><input id="note" aria-label="Note" /></div>
        </l-dropdown>
        <input id="after" aria-label="After" />
      `;
      const note = () => host.querySelector<HTMLInputElement>('#note')!;

      it('Tab from an item reaches a field in the footer and the menu stays open (WCAG 2.1.1 / RGAA 7.3)', async () => {
        await mount(FOOTER_FIXTURE);
        await openViaKey('{ArrowDown}');
        await userEvent.tab();
        await settle();
        expect(deepActiveElement()).toBe(note());
        expect(isOpen()).toBe(true);
      });

      it('typing in that field types there instead of jumping to an item (WCAG 2.1.1 / RGAA 7.3)', async () => {
        await mount(FOOTER_FIXTURE);
        await openViaKey('{ArrowDown}');
        await userEvent.tab();
        await userEvent.keyboard('b');
        await settle();
        expect(note().value).toBe('b');
        expect(deepActiveElement()).toBe(note());
      });

      it('Tab out of the footer closes the menu and focus lands on the next field (WCAG 2.4.3 / RGAA 12.8)', async () => {
        await mount(FOOTER_FIXTURE);
        await openViaKey('{ArrowDown}');
        await userEvent.tab();
        const hidden = waitForEvent(el(), 'after-hide');
        await userEvent.tab();
        await hidden;
        await settle();
        expect(isOpen()).toBe(false);
        expect(deepActiveElement()).toBe(host.querySelector('#after'));
      });

      it('the arrow keys move the caret in a footer text area instead of leaving it (WCAG 2.1.1 / RGAA 7.3)', async () => {
        await mount(`
          <l-dropdown style="--show-duration: 0; --hide-duration: 0">
            <button slot="trigger">Menu</button>
            <l-dropdown-item id="apple">Apple</l-dropdown-item>
            <div slot="footer"><textarea id="note" aria-label="Note"></textarea></div>
          </l-dropdown>
        `);
        const area = host.querySelector<HTMLTextAreaElement>('#note')!;
        await openViaKey('{ArrowDown}');
        await userEvent.tab();
        await userEvent.keyboard('ab{Enter}cd{ArrowUp}X');
        await settle();
        expect(area.value).toBe('abX\ncd');
        expect(deepActiveElement()).toBe(area);
      });

      it('Tab from a submenu item to a footer field closes the submenu (APG menu pattern)', async () => {
        await mount(`
          <l-dropdown style="--show-duration: 0; --hide-duration: 0">
            <button slot="trigger">Menu</button>
            <l-dropdown-item id="share">
              Share
              <l-dropdown-item slot="submenu" id="mail">Mail</l-dropdown-item>
              <l-dropdown-item slot="submenu" id="link">Link</l-dropdown-item>
            </l-dropdown-item>
            <l-dropdown-item id="banana">Banana</l-dropdown-item>
            <div slot="footer"><input id="note" aria-label="Note" /></div>
          </l-dropdown>
        `);
        const share = item('share');
        const shareRow = share.shadowRoot!.querySelector<HTMLElement>('.item')!;
        await openViaKey('{ArrowDown}');
        await userEvent.keyboard('{ArrowRight}');
        await settle();
        expect(share.submenuOpen).toBe(true);
        await userEvent.tab();
        await settle();
        expect(deepActiveElement()).toBe(note());
        expect(share.submenuOpen).toBe(false);
        expect(shareRow.getAttribute('aria-expanded')).toBe('false');
        // The menu's one Tab stop moves back up to the root level with it.
        await userEvent.tab({ shift: true });
        await settle();
        expect(deepActiveElement()).toBe(shareRow);
        expect(isOpen()).toBe(true);
      });

      it('Escape from the footer closes the menu and returns focus to the trigger (WCAG 2.1.2 / RGAA 12.9)', async () => {
        await mount(FOOTER_FIXTURE);
        await openViaKey('{ArrowDown}');
        await userEvent.tab();
        const hidden = waitForEvent(el(), 'after-hide');
        await userEvent.keyboard('{Escape}');
        await hidden;
        await settle();
        expect(isOpen()).toBe(false);
        expect(deepActiveElement()).toBe(trigger());
      });
    });

    it('a menu taller than the window scrolls, so its last item is focused on screen (WCAG 1.4.10 / RGAA 10.11)', async () => {
      // 1280 × 1024 zoomed to 400%.
      await page.viewport(320, 256);
      try {
        const rows = Array.from(
          { length: 14 },
          (_, i) => `<l-dropdown-item id="row${i}">Row ${i}</l-dropdown-item>`,
        ).join('');
        await mount(`
          <l-dropdown style="--show-duration: 0; --hide-duration: 0">
            <button slot="trigger">Menu</button>
            ${rows}
          </l-dropdown>
        `);
        await openViaKey('{ArrowUp}');
        const last = item('row13').shadowRoot!.querySelector<HTMLElement>('.item')!;
        expect(deepActiveElement()).toBe(last);
        expect(panel().getBoundingClientRect().bottom).toBeLessThanOrEqual(window.innerHeight);
        expect(last.getBoundingClientRect().bottom).toBeLessThanOrEqual(window.innerHeight);
        expect(last.getBoundingClientRect().top).toBeGreaterThanOrEqual(0);
      } finally {
        await page.viewport(414, 896);
      }
    });

    it('the keyboard-focused item shows a visible focus ring (WCAG 2.4.7 / RGAA 10.7)', async () => {
      await mount(FIXTURE);
      await openViaKey('{ArrowDown}'); // focus Apple via keyboard (:focus-visible)
      const row = item('apple').shadowRoot!.querySelector<HTMLElement>('.item')!;
      expect(row.matches(':focus-visible')).toBe(true);
      const cs = getComputedStyle(row);
      expect(cs.outlineStyle).not.toBe('none');
      expect(parseFloat(cs.outlineWidth)).toBeGreaterThan(0);
    });
  });
});
