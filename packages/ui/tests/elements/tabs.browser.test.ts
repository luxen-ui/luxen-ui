import { afterEach, describe, expect, it } from 'vite-plus/test';
import { page } from 'vite-plus/test/browser/context';
import '../../src/elements/tabs/index.js';
import type { Tabs } from '../../src/elements/tabs/tabs.js';
import { waitForEvent } from './support/events.js';
import { userEvent } from './support/user-event.js';

// These tests drive l-tabs the way a person would — clicking tabs, pressing
// arrow keys — and assert what a user (or their screen reader, or their CSS)
// observes: selection state, accessible roles and keyboard focus. What is
// painted, the indicator included, is in `tabs-selection-style`. All interactions use userEvent (trusted CDP events).
// l-tabs is a light-DOM progressive element, so document.activeElement works
// directly — no deepActiveElement needed.

let host: HTMLElement;

afterEach(() => host?.remove());

async function mount(html: string): Promise<HTMLElement> {
  host = document.createElement('div');
  host.innerHTML = html;
  document.body.append(host);
  await customElements.whenDefined('l-tabs');
  await settle();
  return host;
}

async function settle() {
  const tabs = host?.querySelector<Tabs & { updateComplete: Promise<unknown> }>('l-tabs');
  if (tabs) await tabs.updateComplete;
  await new Promise((r) => setTimeout(r, 0));
}

const el = () => host.querySelector<Tabs>('l-tabs')!;

// Locator helpers — match what assistive tech sees
const tab = (name: string, opts?: { selected?: boolean; disabled?: boolean }) =>
  page.getByRole('tab', { name, ...opts });
const tablist = () => page.getByRole('tablist');
const tabpanel = (name: string) => page.getByRole('tabpanel', { name });

/** Name of the focused element: a tab's text, or the `aria-label` of a framing input. */
const focused = () =>
  document.activeElement?.getAttribute('aria-label') ?? document.activeElement?.textContent?.trim();

const TABS = `
  <l-tabs>
    <div>
      <button>Tab 1</button>
      <button>Tab 2</button>
    </div>
    <div>Content 1</div>
    <div>Content 2</div>
  </l-tabs>
`;

const THREE_TABS = `
  <l-tabs>
    <div>
      <button>Tab 1</button>
      <button>Tab 2</button>
      <button>Tab 3</button>
    </div>
    <div>Content 1</div>
    <div>Content 2</div>
    <div>Content 3</div>
  </l-tabs>
`;

// ---------------------------------------------------------------------------
// Upgrade without animation frames
// ---------------------------------------------------------------------------

describe('l-tabs upgrades without waiting for an animation frame', () => {
  it('promotes the first child to a tablist role', async () => {
    await mount(TABS);
    expect(el().querySelector('[role="tablist"]')).not.toBeNull();
  });

  it('gives each button a tab role', async () => {
    await mount(TABS);
    const tabs = el().querySelectorAll('[role="tab"]');
    expect(tabs).toHaveLength(2);
  });

  it('promotes content divs to tabpanels', async () => {
    await mount(TABS);
    const panels = el().querySelectorAll('[role="tabpanel"]');
    expect(panels).toHaveLength(2);
  });
});

// ---------------------------------------------------------------------------
// DOM-move survival
// ---------------------------------------------------------------------------

describe('l-tabs survives being moved in the DOM', () => {
  it('still has a tablist after a remove-then-reattach', async () => {
    await mount(TABS);
    const tabs = el();
    // Move the element to another container to test DOM-move survival.
    // Re-attach it inside host (a different parent) so afterEach cleans it up.
    const container = document.createElement('div');
    host.append(container);
    tabs.remove();
    container.append(tabs);
    await settle();
    expect(tabs.querySelector('[role="tablist"]')).not.toBeNull();
  });

  it('still has exactly 2 tab roles after a remove-then-reattach', async () => {
    await mount(TABS);
    const tabs = el();
    const container = document.createElement('div');
    host.append(container);
    tabs.remove();
    container.append(tabs);
    await settle();
    expect(tabs.querySelectorAll('[role="tab"]')).toHaveLength(2);
  });
});

// ---------------------------------------------------------------------------
// No initialization after immediate disconnect
// ---------------------------------------------------------------------------

describe('l-tabs does not initialize after an immediate disconnect', () => {
  it('has no role attributes when connected without children then removed before they arrive', async () => {
    // Simulate the parser-upgrade case: the element is appended with no children
    // yet: the element waits for them. Once disconnected, it must not.
    await customElements.whenDefined('l-tabs');
    const tabs = document.createElement('l-tabs');
    document.body.append(tabs);
    tabs.remove();
    tabs.innerHTML = `<div><button>Tab 1</button><button>Tab 2</button></div><div>Content 1</div>`;
    await settle();
    expect(tabs.querySelector('[role="tablist"]')).toBeNull();
    expect(tabs.querySelector('[role="tab"]')).toBeNull();
  });
});

// ---------------------------------------------------------------------------
// Click selection
// ---------------------------------------------------------------------------

describe('Clicking a tab selects it', () => {
  it('selects Tab 2 when clicked and fires change with its index and name', async () => {
    await mount(TABS);
    let detail: { index: number; name: string | null } | null = null;
    el().addEventListener('change', (e) => {
      detail = { index: e.index, name: e.name };
    });
    await userEvent.click(tab('Tab 2'));
    await settle();
    expect(tab('Tab 2', { selected: true }).elements()).toHaveLength(1);
    expect(detail).toEqual({ index: 1, name: null });
  });

  it('shows the corresponding panel and hides the others after clicking Tab 2', async () => {
    await mount(TABS);
    await userEvent.click(tab('Tab 2'));
    await settle();
    // Panel labelled by Tab 2 is visible; Tab 1 panel is hidden
    expect(tabpanel('Tab 2').elements()).toHaveLength(1);
    const panels = el().querySelectorAll<HTMLElement>('[role="tabpanel"]');
    expect(panels[0].hidden).toBe(true);
    expect(panels[1].hidden).toBe(false);
  });

  it('deselects the previously selected tab when a new one is clicked', async () => {
    await mount(TABS);
    await userEvent.click(tab('Tab 2'));
    await settle();
    expect(tab('Tab 1', { selected: false }).elements()).toHaveLength(1);
    expect(tab('Tab 2', { selected: true }).elements()).toHaveLength(1);
  });
});

// ---------------------------------------------------------------------------
// Keyboard navigation
// ---------------------------------------------------------------------------

describe('A keyboard user can navigate tabs with arrow keys', () => {
  it('ArrowRight moves selection from Tab 1 to Tab 2', async () => {
    await mount(TABS);
    // Click Tab 1 to establish focus on it (click selects + focuses per element contract)
    await userEvent.click(tab('Tab 1'));
    await settle();
    const changed = waitForEvent(el(), 'change');
    await userEvent.keyboard('{ArrowRight}');
    await changed;
    await settle();
    expect(tab('Tab 2', { selected: true }).elements()).toHaveLength(1);
    expect(document.activeElement?.textContent?.trim()).toBe('Tab 2');
  });

  it('ArrowLeft moves selection from Tab 2 to Tab 1', async () => {
    await mount(TABS);
    await userEvent.click(tab('Tab 2'));
    await settle();
    const changed = waitForEvent(el(), 'change');
    await userEvent.keyboard('{ArrowLeft}');
    await changed;
    await settle();
    expect(tab('Tab 1', { selected: true }).elements()).toHaveLength(1);
    expect(document.activeElement?.textContent?.trim()).toBe('Tab 1');
  });

  it('ArrowRight wraps from the last tab to the first', async () => {
    await mount(THREE_TABS);
    await userEvent.click(tab('Tab 3'));
    await settle();
    const changed = waitForEvent(el(), 'change');
    await userEvent.keyboard('{ArrowRight}');
    await changed;
    await settle();
    expect(tab('Tab 1', { selected: true }).elements()).toHaveLength(1);
    expect(document.activeElement?.textContent?.trim()).toBe('Tab 1');
  });

  it('ArrowLeft wraps from the first tab to the last', async () => {
    await mount(THREE_TABS);
    await userEvent.click(tab('Tab 1'));
    await settle();
    const changed = waitForEvent(el(), 'change');
    await userEvent.keyboard('{ArrowLeft}');
    await changed;
    await settle();
    expect(tab('Tab 3', { selected: true }).elements()).toHaveLength(1);
    expect(document.activeElement?.textContent?.trim()).toBe('Tab 3');
  });

  it('Home jumps to the first tab from any position', async () => {
    await mount(THREE_TABS);
    await userEvent.click(tab('Tab 3'));
    await settle();
    const changed = waitForEvent(el(), 'change');
    await userEvent.keyboard('{Home}');
    await changed;
    await settle();
    expect(tab('Tab 1', { selected: true }).elements()).toHaveLength(1);
    expect(document.activeElement?.textContent?.trim()).toBe('Tab 1');
  });

  it('End jumps to the last tab from any position', async () => {
    await mount(THREE_TABS);
    await userEvent.click(tab('Tab 1'));
    await settle();
    const changed = waitForEvent(el(), 'change');
    await userEvent.keyboard('{End}');
    await changed;
    await settle();
    expect(tab('Tab 3', { selected: true }).elements()).toHaveLength(1);
    expect(document.activeElement?.textContent?.trim()).toBe('Tab 3');
  });

  it('moves with an arrow key while Shift is held, in every browser', async () => {
    await mount(THREE_TABS);
    await userEvent.click(tab('Tab 1'));
    await settle();
    await userEvent.keyboard('{Shift>}{ArrowRight}{/Shift}');
    await settle();
    expect(tab('Tab 2', { selected: true }).elements()).toHaveLength(1);
    expect(document.activeElement?.textContent?.trim()).toBe('Tab 2');
  });

  it('leaves Alt, Ctrl and Meta with an arrow to the browser', async () => {
    await mount(THREE_TABS);
    await userEvent.click(tab('Tab 1'));
    // Dispatched: the real combination would send the test page back in history.
    for (const modifier of ['altKey', 'ctrlKey', 'metaKey']) {
      const event = new KeyboardEvent('keydown', {
        key: 'ArrowRight',
        bubbles: true,
        cancelable: true,
        [modifier]: true,
      });
      document.activeElement!.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(false);
    }
    expect(selected()).toEqual(['Tab 1']);
  });

  it('follows the reading direction in a right-to-left page', async () => {
    await mount(`<div dir="rtl">${THREE_TABS}</div>`);
    await userEvent.click(tab('Tab 1'));
    await userEvent.keyboard('{ArrowLeft}');
    await settle();
    expect(focused()).toBe('Tab 2');
    // Shift goes through the element's own key handling in every browser.
    await userEvent.keyboard('{Shift>}{ArrowLeft}{/Shift}');
    await settle();
    expect(focused()).toBe('Tab 3');
  });

  it('answers an arrow keydown dispatched by a script', async () => {
    await mount(THREE_TABS);
    await userEvent.click(tab('Tab 1'));
    await settle();
    // The one exception to "userEvent only": what is tested here IS a
    // script-dispatched keydown (a consumer's test, a shortcut library),
    // which the browser's focusgroup ignores and the element must answer.
    document.activeElement!.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }),
    );
    await settle();
    expect(tab('Tab 2', { selected: true }).elements()).toHaveLength(1);
    expect(document.activeElement?.textContent?.trim()).toBe('Tab 2');
  });

  it('reaches and selects a tab added after setup', async () => {
    // A fourth panel is already there: only the tablist changes.
    await mount(
      THREE_TABS.replace('<div>Content 3</div>', '<div>Content 3</div><div>Content 4</div>'),
    );
    const added = document.createElement('button');
    added.textContent = 'Tab 4';
    el().querySelector('[role="tablist"]')!.append(added);
    await settle();
    await userEvent.click(tab('Tab 3'));
    await settle();
    await userEvent.keyboard('{ArrowRight}');
    await settle();
    expect(tab('Tab 4', { selected: true }).elements()).toHaveLength(1);
    expect(tabpanel('Tab 4').elements()).toHaveLength(1);
  });
});

// ---------------------------------------------------------------------------
// Disabled tabs
// ---------------------------------------------------------------------------

// A natively-disabled button cannot take focus. If selection lands on one, the
// roving tabindex entry point moves to an unfocusable element and the whole
// tablist drops out of the tab sequence — so a disabled tab must never be
// reachable by arrow keys, Home/End, a click, or the `active` property.

const DISABLED_MIDDLE = `
  <l-tabs>
    <div>
      <button>Tab 1</button>
      <button disabled>Tab 2</button>
      <button>Tab 3</button>
    </div>
    <div>Content 1</div>
    <div>Content 2</div>
    <div>Content 3</div>
  </l-tabs>
`;

const DISABLED_FIRST = `
  <l-tabs>
    <div>
      <button disabled>Tab 1</button>
      <button>Tab 2</button>
      <button>Tab 3</button>
    </div>
    <div>Content 1</div>
    <div>Content 2</div>
    <div>Content 3</div>
  </l-tabs>
`;

const ARIA_DISABLED_MIDDLE = `
  <l-tabs>
    <div>
      <button>Tab 1</button>
      <button aria-disabled="true">Tab 2</button>
      <button>Tab 3</button>
    </div>
    <div>Content 1</div>
    <div>Content 2</div>
    <div>Content 3</div>
  </l-tabs>
`;

describe('A keyboard user cannot land on a disabled tab', () => {
  it('ArrowRight skips over the disabled tab', async () => {
    await mount(DISABLED_MIDDLE);
    await userEvent.click(tab('Tab 1'));
    await settle();
    const changed = waitForEvent(el(), 'change');
    await userEvent.keyboard('{ArrowRight}');
    await changed;
    await settle();
    expect(tab('Tab 3', { selected: true }).elements()).toHaveLength(1);
    expect(document.activeElement?.textContent?.trim()).toBe('Tab 3');
  });

  it('ArrowLeft skips over the disabled tab', async () => {
    await mount(DISABLED_MIDDLE);
    await userEvent.click(tab('Tab 3'));
    await settle();
    const changed = waitForEvent(el(), 'change');
    await userEvent.keyboard('{ArrowLeft}');
    await changed;
    await settle();
    expect(tab('Tab 1', { selected: true }).elements()).toHaveLength(1);
    expect(document.activeElement?.textContent?.trim()).toBe('Tab 1');
  });

  it('Home selects the first enabled tab, not a disabled first tab', async () => {
    await mount(DISABLED_FIRST);
    await userEvent.click(tab('Tab 3'));
    await settle();
    const changed = waitForEvent(el(), 'change');
    await userEvent.keyboard('{Home}');
    await changed;
    await settle();
    expect(tab('Tab 2', { selected: true }).elements()).toHaveLength(1);
    expect(document.activeElement?.textContent?.trim()).toBe('Tab 2');
  });

  it('End selects the last enabled tab, not a disabled last tab', async () => {
    await mount(`
      <l-tabs>
        <div>
          <button>Tab 1</button>
          <button>Tab 2</button>
          <button disabled>Tab 3</button>
        </div>
        <div>Content 1</div>
        <div>Content 2</div>
        <div>Content 3</div>
      </l-tabs>
    `);
    await userEvent.click(tab('Tab 1'));
    await settle();
    const changed = waitForEvent(el(), 'change');
    await userEvent.keyboard('{End}');
    await changed;
    await settle();
    expect(tab('Tab 2', { selected: true }).elements()).toHaveLength(1);
    expect(document.activeElement?.textContent?.trim()).toBe('Tab 2');
  });

  it('keeps selection and focus together, so the tab sequence is never lost (WCAG 2.1.1 / RGAA 7.3)', async () => {
    await mount(DISABLED_MIDDLE);
    await userEvent.click(tab('Tab 1'));
    await settle();
    await userEvent.keyboard('{ArrowRight}');
    await settle();
    // Focus and selection sit on the same tab, and Tab leaves the tablist from it.
    expect(focused()).toBe('Tab 3');
    expect(tab('Tab 3', { selected: true }).elements()).toHaveLength(1);
    await userEvent.tab();
    expect(document.activeElement).toBe(tabpanel('Tab 3').query());
  });

  it('re-enters the tablist on the selected tab, never on a disabled one', async () => {
    await mount(DISABLED_MIDDLE);
    await userEvent.click(tab('Tab 1'));
    await settle();
    await userEvent.keyboard('{ArrowRight}');
    await settle();
    await userEvent.tab();
    await userEvent.tab({ shift: true });
    expect(focused()).toBe('Tab 3');
  });

  it('skips an aria-disabled tab with the arrow keys, exactly like a native one', async () => {
    await mount(ARIA_DISABLED_MIDDLE);
    await userEvent.click(tab('Tab 1'));
    await settle();
    await userEvent.keyboard('{ArrowRight}');
    await settle();
    expect(tab('Tab 3', { selected: true }).elements()).toHaveLength(1);
  });

  it('leaves an aria-disabled tab out of the tab sequence too', async () => {
    await mount(ARIA_DISABLED_MIDDLE);
    await userEvent.click(tab('Tab 1'));
    await settle();
    // `aria-disabled` keeps the button focusable in principle, but the roving
    // tabindex only ever promotes the selected tab — so Tab walks straight past
    // it and out of the tablist, onto the open panel. There is no keyboard
    // route to an aria-disabled tab, same as a native disabled one.
    await userEvent.tab();
    const panel = tabpanel('Tab 1').query();
    expect(panel).not.toBeNull();
    expect(document.activeElement).toBe(panel);
  });
});

describe('A disabled tab cannot be selected', () => {
  it('exposes the disabled state to assistive tech (WCAG 4.1.2 / RGAA 7.1)', async () => {
    await mount(DISABLED_MIDDLE);
    expect(tab('Tab 2', { disabled: true }).elements()).toHaveLength(1);
  });

  it('does not fire change when arrowing past a disabled tab', async () => {
    await mount(DISABLED_MIDDLE);
    await userEvent.click(tab('Tab 1'));
    await settle();
    const events: Array<{ index: number }> = [];
    el().addEventListener('change', (e) => events.push({ index: e.index }));
    await userEvent.keyboard('{ArrowRight}');
    await settle();
    // One event, for Tab 3 — never an intermediate one for the disabled Tab 2.
    expect(events).toEqual([{ index: 2 }]);
  });

  // A click on a disabled tab is not covered here: userEvent refuses to click an
  // element the browser reports as not enabled (it retries until it times out),
  // for both `disabled` and `aria-disabled`. The click path is still guarded in
  // the element — a real pointer can reach an `aria-disabled` button.

  it('falls back to the first enabled tab when the initial active points at a disabled one', async () => {
    await mount(`
      <l-tabs active="0">
        <div>
          <button disabled>Tab 1</button>
          <button>Tab 2</button>
        </div>
        <div>Content 1</div>
        <div>Content 2</div>
      </l-tabs>
    `);
    expect(tab('Tab 2', { selected: true }).elements()).toHaveLength(1);
    const panels = el().querySelectorAll<HTMLElement>('[role="tabpanel"]');
    expect(panels[0].hidden).toBe(true);
    expect(panels[1].hidden).toBe(false);
  });

  it('leaves the selection untouched when active is set to a disabled index', async () => {
    await mount(DISABLED_MIDDLE);
    el().active = '1';
    await settle();
    expect(tab('Tab 1', { selected: true }).elements()).toHaveLength(1);
    // The property must not keep lying about a selection that never happened.
    expect(el().active).toBe('0');
  });

  it('keeps each tab wired to its own panel when a middle tab is disabled', async () => {
    await mount(DISABLED_MIDDLE);
    await userEvent.click(tab('Tab 3'));
    await settle();
    const panels = el().querySelectorAll<HTMLElement>('[role="tabpanel"]');
    expect(panels[2].hidden).toBe(false);
    expect(panels[2].textContent?.trim()).toBe('Content 3');
  });
});

// ---------------------------------------------------------------------------
// Selection by name, and tabs that change at runtime
// ---------------------------------------------------------------------------

const NAMED = `
  <l-tabs active="billing">
    <div>
      <button name="account">Account</button>
      <button name="billing">Billing</button>
      <button name="team">Team</button>
    </div>
    <div>Your account.</div>
    <div>Your invoices.</div>
    <div>Your team.</div>
  </l-tabs>
`;

const selected = () =>
  page
    .getByRole('tab', { selected: true })
    .elements()
    .map((e: Element) => e.textContent?.trim());
const openPanels = () =>
  page
    .getByRole('tabpanel')
    .elements()
    .map((e: Element) => e.textContent?.trim());

/** Adds a tab and its panel at `index`, as a framework list would. */
function addTab(label: string, index: number, attrs = '') {
  const list = el().querySelector('div')!;
  const button = `<button ${attrs}>${label}</button>`;
  const tabs = list.querySelectorAll('button');
  if (tabs[index]) tabs[index].insertAdjacentHTML('beforebegin', button);
  else list.insertAdjacentHTML('beforeend', button);
  el().children[index].insertAdjacentHTML('afterend', `<div>${label} panel</div>`);
}

function removeTab(index: number) {
  el().children[index + 1].remove();
  el().querySelectorAll('div:first-child > button')[index].remove();
}

function recordChanges() {
  const events: Array<[string | null, number]> = [];
  el().addEventListener('change', (e) => events.push([e.name, e.index]));
  return events;
}

describe('An app selects a tab by its name', () => {
  it('opens the tab named by the active attribute', async () => {
    await mount(NAMED);
    expect(selected()).toEqual(['Billing']);
    expect(openPanels()).toEqual(['Your invoices.']);
  });

  it('reports the name of the tab the user picks, and holds it in active', async () => {
    await mount(NAMED);
    const events = recordChanges();
    await userEvent.click(tab('Team'));
    expect(events).toEqual([['team', 2]]);
    expect(el().active).toBe('team');
  });

  it('follows active silently when the app sets it', async () => {
    await mount(NAMED);
    const events = recordChanges();
    el().active = 'account';
    await settle();
    expect(selected()).toEqual(['Account']);
    expect(events).toEqual([]);
  });

  it('starts on the tab marked aria-selected when active is not set', async () => {
    await mount(
      NAMED.replace(' active="billing"', '').replace('name="team"', '$& aria-selected="true"'),
    );
    expect(selected()).toEqual(['Team']);
  });

  it('selects a tab rendered after active asked for it', async () => {
    await mount(TABS.replace('<l-tabs>', '<l-tabs active="2">'));
    expect(selected()).toEqual(['Tab 1']);
    addTab('Tab 3', 2);
    await settle();
    expect(selected()).toEqual(['Tab 3']);
    expect(el().active).toBe('2');
  });

  it('selects a new tab whether active is set before or after adding it', async () => {
    await mount(NAMED);
    el().active = 'orders';
    addTab('Orders', 3, 'name="orders"');
    await settle();
    expect(selected()).toEqual(['Orders']);

    addTab('Reports', 4, 'name="reports"');
    el().active = 'reports';
    await settle();
    expect(selected()).toEqual(['Reports']);
    expect(el().active).toBe('reports');
  });

  it('forgets a name that matched no tab once the user picks one', async () => {
    await mount(NAMED);
    el().active = 'orders';
    await settle();
    expect(el().active).toBe('billing');
    await userEvent.click(tab('Account'));
    addTab('Orders', 3, 'name="orders"');
    await settle();
    expect(selected()).toEqual(['Account']);
  });
});

describe('A name that waits for its tab can be cancelled', () => {
  it('when the app sets the current name again', async () => {
    await mount(NAMED);
    el().active = 'orders';
    await settle();
    el().active = 'billing';
    addTab('Orders', 3, 'name="orders"');
    await settle();
    expect(selected()).toEqual(['Billing']);
  });

  it('when the app then asks for a disabled tab', async () => {
    await mount(NAMED.replace('name="team"', '$& disabled'));
    el().active = 'orders';
    await settle();
    el().active = 'team';
    await settle();
    addTab('Orders', 3, 'name="orders"');
    await settle();
    expect(selected()).toEqual(['Billing']);
    expect(el().active).toBe('billing');
  });
});

/** Removes a tab as a list without keys does: the buttons and panels are reused. */
function removeTabInPlace(index: number) {
  const tabs = [...el().querySelectorAll<HTMLButtonElement>('div:first-child > button')];
  const panels = [...el().children].slice(1);
  for (let i = index; i < tabs.length - 1; i++) {
    tabs[i].textContent = tabs[i + 1].textContent;
    tabs[i].name = tabs[i + 1].name;
    panels[i].textContent = panels[i + 1].textContent;
  }
  tabs[tabs.length - 1].remove();
  panels[panels.length - 1].remove();
}

describe('The selected tab stays selected when the tabs around it change', () => {
  it('when a framework reuses the buttons for other tabs', async () => {
    await mount(NAMED);
    const events = recordChanges();
    removeTabInPlace(0);
    await settle();
    expect(selected()).toEqual(['Billing']);
    expect(openPanels()).toEqual(['Your invoices.']);
    expect(el().active).toBe('billing');
    expect(events).toEqual([]);
  });

  it('says so when its button is reused after it was removed', async () => {
    await mount(NAMED);
    const events = recordChanges();
    removeTabInPlace(1);
    await settle();
    expect(selected()).toEqual(['Team']);
    expect(events).toEqual([['team', 1]]);
  });

  it('hands over to the next tab when a tab before it is removed as well', async () => {
    await mount(`
      <l-tabs active="c">
        <div>${['a', 'b', 'c', 'd', 'e'].map((v) => `<button name="${v}">${v}</button>`).join('')}</div>
        ${'<div>Content</div>'.repeat(5)}
      </l-tabs>
    `);
    removeTab(2);
    removeTab(0);
    await settle();
    expect(selected()).toEqual(['d']);
  });

  it('when a tab before it is removed', async () => {
    await mount(THREE_TABS);
    await userEvent.click(tab('Tab 3'));
    const events = recordChanges();
    removeTab(0);
    await settle();
    expect(selected()).toEqual(['Tab 3']);
    expect(openPanels()).toEqual(['Content 3']);
    expect(el().active).toBe('1');
    expect(events).toEqual([]);
  });

  it('when a tab is inserted before it', async () => {
    await mount(NAMED);
    addTab('Orders', 0);
    await settle();
    expect(selected()).toEqual(['Billing']);
    expect(openPanels()).toEqual(['Your invoices.']);
  });

  it('when a framework renders every tab again', async () => {
    await mount(NAMED);
    await userEvent.click(tab('Team'));
    const events = recordChanges();
    const copy = document.createElement('div');
    copy.innerHTML = NAMED;
    el().replaceChildren(...copy.firstElementChild!.children);
    await settle();
    expect(selected()).toEqual(['Team']);
    expect(events).toEqual([]);
  });

  it('hands over to the next tab, and says so, when it is removed itself', async () => {
    await mount(NAMED);
    const events = recordChanges();
    removeTab(1);
    await settle();
    expect(selected()).toEqual(['Team']);
    expect(openPanels()).toEqual(['Your team.']);
    expect(events).toEqual([['team', 1]]);
  });
});

describe('Tabs disabled or enabled at runtime', () => {
  it('reaches a tab with the arrow keys once it is enabled', async () => {
    await mount(DISABLED_MIDDLE);
    (tab('Tab 2').element() as HTMLButtonElement).disabled = false;
    await settle();
    await userEvent.click(tab('Tab 1'));
    await userEvent.keyboard('{ArrowRight}');
    await settle();
    expect(focused()).toBe('Tab 2');
    expect(selected()).toEqual(['Tab 2']);
  });

  it('skips a tab with the arrow keys once it is aria-disabled', async () => {
    await mount(THREE_TABS);
    await userEvent.click(tab('Tab 1'));
    tab('Tab 2').element().setAttribute('aria-disabled', 'true');
    await settle();
    await userEvent.keyboard('{ArrowRight}');
    await settle();
    expect(focused()).toBe('Tab 3');
    expect(selected()).toEqual(['Tab 3']);
  });

  it('hands selection and focus to the next tab when the selected one is disabled', async () => {
    await mount(THREE_TABS);
    await userEvent.click(tab('Tab 1'));
    const events = recordChanges();
    (tab('Tab 1').element() as HTMLButtonElement).disabled = true;
    await settle();
    expect(selected()).toEqual(['Tab 2']);
    expect(focused()).toBe('Tab 2');
    expect(events).toEqual([[null, 1]]);
  });
});

describe('l-tabs lives with the markup around it', () => {
  it('does not submit the form it sits in', async () => {
    await mount(`<form>${TABS}</form>`);
    let submits = 0;
    host.querySelector('form')!.addEventListener('submit', (e) => {
      e.preventDefault();
      submits++;
    });
    await userEvent.click(tab('Tab 2'));
    await settle();
    expect(selected()).toEqual(['Tab 2']);
    expect(submits).toBe(0);
  });

  it('sets itself up when its children come long after it', async () => {
    host = document.createElement('div');
    host.innerHTML = '<l-tabs></l-tabs>';
    document.body.append(host);
    await new Promise((r) => setTimeout(r, 50));
    const source = document.createElement('div');
    source.innerHTML = TABS;
    el().append(...source.firstElementChild!.children);
    await settle();
    expect(selected()).toEqual(['Tab 1']);
    expect(openPanels()).toEqual(['Content 1']);
  });

  it('tells its own change from the one of an l-tabs nested in a panel by the target', async () => {
    await mount(`
      <l-tabs>
        <div><button>Outer 1</button><button>Outer 2</button></div>
        <div>${TABS}</div>
        <div>Content</div>
      </l-tabs>
    `);
    const own: boolean[] = [];
    el().addEventListener('change', (e) => own.push(e.target === el()));
    await userEvent.click(tab('Tab 2'));
    await settle();
    expect(own).toEqual([false]);
    expect(selected()).toEqual(['Outer 1', 'Tab 2']);

    await userEvent.click(tab('Outer 2'));
    await settle();
    expect(own).toEqual([false, true]);
  });

  it('leaves the tabs first in the tablist, where hydration expects them', async () => {
    await mount(TABS);
    expect(page.getByRole('tablist').element().firstElementChild).toBe(tab('Tab 1').element());
  });

  it('keeps the ids the author wrote', async () => {
    await mount(`
      <l-tabs>
        <div><button id="t-account">Account</button><button>Billing</button></div>
        <div>Your account.</div>
        <div id="p-billing">Your invoices.</div>
      </l-tabs>
    `);
    expect(tab('Account').element().id).toBe('t-account');
    expect(tab('Billing').element().getAttribute('aria-controls')).toBe('p-billing');
    expect(tabpanel('Account').elements()).toHaveLength(1);
  });

  it('gives a copy of itself ids of its own', async () => {
    await mount(TABS);
    host.append(el().cloneNode(true));
    await settle();
    const ids = [...host.querySelectorAll('[role="tab"], [role="tabpanel"]')].map((e) => e.id);
    expect(new Set(ids).size).toBe(8);
  });
});

// ---------------------------------------------------------------------------
// Vertical orientation
// ---------------------------------------------------------------------------

describe('A keyboard user navigates a vertical tab list with up/down arrows', () => {
  it('ArrowDown moves selection from Tab 1 to Tab 2 in a vertical tablist', async () => {
    await mount(`
      <l-tabs orientation="vertical">
        <div>
          <button>Tab 1</button>
          <button>Tab 2</button>
        </div>
        <div>Content 1</div>
        <div>Content 2</div>
      </l-tabs>
    `);
    await userEvent.click(tab('Tab 1'));
    await settle();
    const changed = waitForEvent(el(), 'change');
    await userEvent.keyboard('{ArrowDown}');
    await changed;
    await settle();
    expect(tab('Tab 2', { selected: true }).elements()).toHaveLength(1);
  });

  it('switches to up/down arrows when the orientation changes at runtime', async () => {
    await mount(THREE_TABS);
    el().orientation = 'vertical';
    await settle();
    await userEvent.click(tab('Tab 1'));
    await settle();
    await userEvent.keyboard('{ArrowRight}');
    await settle();
    expect(tab('Tab 1', { selected: true }).elements()).toHaveLength(1);
    await userEvent.keyboard('{ArrowDown}');
    await settle();
    expect(tab('Tab 2', { selected: true }).elements()).toHaveLength(1);
  });
});

// ---------------------------------------------------------------------------
// Panel tab stop (APG: conditional tabindex)
// ---------------------------------------------------------------------------

const LINK_FIRST = `
  <l-tabs>
    <div>
      <button>Tab 1</button>
      <button>Tab 2</button>
    </div>
    <div><p><a href="#report">Jump to the report</a> — updated hourly.</p></div>
    <div>Content 2</div>
  </l-tabs>
`;

const PROSE_FIRST = `
  <l-tabs>
    <div>
      <button>Tab 1</button>
      <button>Tab 2</button>
    </div>
    <div>
      <p>Usage for the current period.</p>
      <a href="#report">Jump to the report</a>
    </div>
    <div>Content 2</div>
  </l-tabs>
`;

describe('A panel joins the tab sequence only when its first content is not focusable', () => {
  it('drops the panel tab stop when the panel opens with a link', async () => {
    await mount(LINK_FIRST);
    const panel = tabpanel('Tab 1').query()!;
    expect(panel.hasAttribute('tabindex')).toBe(false);
  });

  it('sends Tab straight to that link instead of stopping on the panel box', async () => {
    await mount(LINK_FIRST);
    await userEvent.click(tab('Tab 1'));
    await settle();
    await userEvent.tab();
    expect(document.activeElement?.textContent?.trim()).toBe('Jump to the report');
  });

  it('keeps the panel tab stop when the panel opens with prose, link below or not', async () => {
    // The APG's second clause: a link lower down is no reason to strand the
    // paragraph above it outside the tab sequence.
    await mount(PROSE_FIRST);
    const panel = tabpanel('Tab 1').query()!;
    expect(panel.getAttribute('tabindex')).toBe('0');
  });

  it('lands on the panel first when the panel opens with prose', async () => {
    await mount(PROSE_FIRST);
    await userEvent.click(tab('Tab 1'));
    await settle();
    await userEvent.tab();
    expect(document.activeElement).toBe(tabpanel('Tab 1').query());
  });

  it('drops the panel tab stop when the panel opens with a button', async () => {
    await mount(`
      <l-tabs>
        <div><button>Tab 1</button><button>Tab 2</button></div>
        <div><button class="l-button" type="button">Refresh</button><p>Then some text.</p></div>
        <div>Content 2</div>
      </l-tabs>
    `);
    expect(tabpanel('Tab 1').query()!.hasAttribute('tabindex')).toBe(false);
  });

  it('sends Tab straight to that button', async () => {
    await mount(`
      <l-tabs>
        <div><button>Tab 1</button><button>Tab 2</button></div>
        <div><button class="l-button" type="button">Refresh</button><p>Then some text.</p></div>
        <div>Content 2</div>
      </l-tabs>
    `);
    await userEvent.click(tab('Tab 1'));
    await settle();
    await userEvent.tab();
    expect(document.activeElement?.textContent?.trim()).toBe('Refresh');
  });

  it('keeps the stop when that first button is out of the tab sequence', async () => {
    await mount(`
      <l-tabs>
        <div><button>Tab 1</button><button>Tab 2</button></div>
        <div><button tabindex="-1">Copy</button><p>Then some text.</p></div>
        <div>Content 2</div>
      </l-tabs>
    `);
    expect(tabpanel('Tab 1').query()!.getAttribute('tabindex')).toBe('0');
  });

  it('keeps the stop when the tab stop is in a group around the tabs', async () => {
    await mount(`
      <div role="toolbar" aria-label="Page">
        <button tabindex="0">Help</button>
        <l-tabs>
          <div><button>Tab 1</button><button>Tab 2</button></div>
          <div><button tabindex="-1">Copy</button><p>Then some text.</p></div>
          <div>Content 2</div>
        </l-tabs>
      </div>
    `);
    expect(tabpanel('Tab 1').query()!.getAttribute('tabindex')).toBe('0');
  });

  it('drops the stop for a toolbar entered on another of its buttons', async () => {
    await mount(`
      <l-tabs>
        <div><button>Tab 1</button><button>Tab 2</button></div>
        <div>
          <div role="toolbar" aria-label="Format">
            <button tabindex="-1">Bold</button><button tabindex="0">Italic</button>
          </div>
        </div>
        <div>Content 2</div>
      </l-tabs>
    `);
    expect(tabpanel('Tab 1').query()!.hasAttribute('tabindex')).toBe(false);
  });

  it('keeps the stop when that first button is disabled', async () => {
    // A disabled button takes no tab stop, so the panel still needs one of its
    // own — otherwise nothing in the panel is reachable from the tablist.
    await mount(`
      <l-tabs>
        <div><button>Tab 1</button><button>Tab 2</button></div>
        <div><button class="l-button" type="button" disabled>Refresh</button><p>Then some text.</p></div>
        <div>Content 2</div>
      </l-tabs>
    `);
    expect(tabpanel('Tab 1').query()!.getAttribute('tabindex')).toBe('0');
  });

  it('descends through wrappers, so a link nested in a heading still counts', async () => {
    await mount(`
      <l-tabs>
        <div><button>Tab 1</button><button>Tab 2</button></div>
        <div><h2><span><a href="#x">Linked heading</a></span></h2></div>
        <div>Content 2</div>
      </l-tabs>
    `);
    expect(tabpanel('Tab 1').query()!.hasAttribute('tabindex')).toBe(false);
  });

  it('does not mistake a style block for the panel content', async () => {
    await mount(`
      <l-tabs>
        <div><button>Tab 1</button><button>Tab 2</button></div>
        <div><style>.x { color: red }</style><a href="#x">A link</a></div>
        <div>Content 2</div>
      </l-tabs>
    `);
    expect(tabpanel('Tab 1').query()!.hasAttribute('tabindex')).toBe(false);
  });

  it('stops on an image rather than skipping ahead to a link below it', async () => {
    await mount(`
      <l-tabs>
        <div><button>Tab 1</button><button>Tab 2</button></div>
        <div><img alt="Chart" src="data:image/gif;base64,R0lGODlhAQABAAAAACw="><a href="#x">A link</a></div>
        <div>Content 2</div>
      </l-tabs>
    `);
    expect(tabpanel('Tab 1').query()!.getAttribute('tabindex')).toBe('0');
  });

  it('keeps the stop on a panel holding nothing focusable at all', async () => {
    await mount(TABS);
    expect(tabpanel('Tab 1').query()!.getAttribute('tabindex')).toBe('0');
  });

  it('re-decides when the panel is filled after mount', async () => {
    // Hosts render into a panel once their data lands, long after setup — the
    // decision cannot be frozen at connectedCallback.
    await mount(`
      <l-tabs>
        <div><button>Tab 1</button><button>Tab 2</button></div>
        <div></div>
        <div>Content 2</div>
      </l-tabs>
    `);
    const panel = tabpanel('Tab 1').query()!;
    expect(panel.getAttribute('tabindex')).toBe('0');

    panel.innerHTML = '<p><a href="#x">Arrived late</a></p>';
    await new Promise((r) => setTimeout(r, 0));
    expect(panel.hasAttribute('tabindex')).toBe(false);
  });

  it('gives the stop back when the focusable content is removed again', async () => {
    await mount(LINK_FIRST);
    const panel = tabpanel('Tab 1').query()!;
    expect(panel.hasAttribute('tabindex')).toBe(false);

    panel.innerHTML = '<p>Nothing to click here.</p>';
    await new Promise((r) => setTimeout(r, 0));
    expect(panel.getAttribute('tabindex')).toBe('0');
  });

  it("does not count a hidden input as the panel's first content", async () => {
    // A CSRF field is a routine first child of a form panel; it renders nothing
    // and takes no focus, so the prose after it still needs the panel stop.
    await mount(`
      <l-tabs>
        <div><button>Tab 1</button><button>Tab 2</button></div>
        <div><input type="hidden" name="csrf" value="x"><p>Visible prose.</p><a href="#z">link</a></div>
        <div>Content 2</div>
      </l-tabs>
    `);
    expect(tabpanel('Tab 1').query()!.getAttribute('tabindex')).toBe('0');
  });

  it("does not count display:none content as the panel's first content", async () => {
    await mount(`
      <l-tabs>
        <div><button>Tab 1</button><button>Tab 2</button></div>
        <div><div style="display:none"><a href="#x">Hidden link</a></div><p>Visible prose.</p></div>
        <div>Content 2</div>
      </l-tabs>
    `);
    expect(tabpanel('Tab 1').query()!.getAttribute('tabindex')).toBe('0');
  });

  it('keeps the stop when the first content is inert', async () => {
    // Inert content is visible but unfocusable, so it settles the question —
    // unlike an unrendered block, which is skipped.
    await mount(`
      <l-tabs>
        <div><button>Tab 1</button><button>Tab 2</button></div>
        <div><div inert><p>Saving…</p></div><a href="#x">A link</a></div>
        <div>Content 2</div>
      </l-tabs>
    `);
    expect(tabpanel('Tab 1').query()!.getAttribute('tabindex')).toBe('0');
  });

  it('does not blur the panel when content arrives while it holds focus', async () => {
    await mount(`
      <l-tabs>
        <div><button>Tab 1</button><button>Tab 2</button></div>
        <div>Prose only for now.</div>
        <div>Content 2</div>
      </l-tabs>
    `);
    const panel = tabpanel('Tab 1').query()!;
    panel.focus();
    expect(document.activeElement).toBe(panel);

    panel.innerHTML = '<p><a href="#y">Arrived late</a></p>';
    await new Promise((r) => setTimeout(r, 0));

    // The stop is kept while focus is on it — losing it would drop the user at
    // the top of the document.
    expect(document.activeElement).toBe(panel);
    expect(panel.getAttribute('tabindex')).toBe('0');
  });

  it('retakes the decision once focus leaves the panel', async () => {
    await mount(`
      <l-tabs>
        <div><button>Tab 1</button><button>Tab 2</button></div>
        <div>Prose only for now.</div>
        <div>Content 2</div>
      </l-tabs>
    `);
    const panel = tabpanel('Tab 1').query()!;
    panel.focus();
    panel.innerHTML = '<p><a href="#y">Arrived late</a></p>';
    await new Promise((r) => setTimeout(r, 0));

    tab('Tab 1').element().focus();
    await new Promise((r) => setTimeout(r, 0));
    expect(panel.hasAttribute('tabindex')).toBe(false);
  });

  it('retakes the decision when a custom element upgrades later', async () => {
    const tag = `x-late-${Math.random().toString(36).slice(2, 8)}`;
    await mount(`
      <l-tabs>
        <div><button>Tab 1</button><button>Tab 2</button></div>
        <div><${tag}></${tag}></div>
        <div>Content 2</div>
      </l-tabs>
    `);
    const panel = tabpanel('Tab 1').query()!;
    // Undecidable while the element is unknown, so the panel keeps its stop.
    expect(panel.getAttribute('tabindex')).toBe('0');

    customElements.define(
      tag,
      class extends HTMLElement {
        connectedCallback() {
          this.attachShadow({ mode: 'open' }).innerHTML = '<button>Shadow control</button>';
        }
      },
    );
    await customElements.whenDefined(tag);
    await new Promise((r) => setTimeout(r, 10));
    expect(panel.hasAttribute('tabindex')).toBe(false);
  });

  it('wires a panel added after setup', async () => {
    await mount(TABS);
    const tabs = el();
    tabs.querySelector('div')!.insertAdjacentHTML('beforeend', '<button>Tab 3</button>');
    tabs.insertAdjacentHTML('beforeend', '<div><a href="#x">Third panel link</a></div>');
    await new Promise((r) => setTimeout(r, 0));

    const panels = tabs.querySelectorAll('[role="tabpanel"]');
    expect(panels).toHaveLength(3);
    expect(tabs.querySelectorAll('[role="tab"]')).toHaveLength(3);
    // And the new panel gets the same verdict as one present from the start.
    expect(panels[2].hasAttribute('tabindex')).toBe(false);
  });

  it('does not churn the attribute when nothing changed', async () => {
    await mount(TABS);
    const panel = tabpanel('Tab 1').query()!;
    const writes: string[] = [];
    const spy = new MutationObserver((records) => {
      for (const r of records) if (r.attributeName === 'tabindex') writes.push('write');
    });
    spy.observe(panel, { attributes: true });

    panel.insertAdjacentHTML('beforeend', '<span> more prose</span>');
    await new Promise((r) => setTimeout(r, 0));
    spy.disconnect();

    // The verdict is unchanged (still prose-first), so no attribute write.
    expect(writes).toEqual([]);
  });

  it('hands the stop to an iframe the panel opens with', async () => {
    // Tab moves into an iframe's content, so the panel needs no stop of its own.
    await mount(`
      <l-tabs>
        <div><button>Tab 1</button><button>Tab 2</button></div>
        <div><iframe title="Map" src="about:blank"></iframe></div>
        <div>Content 2</div>
      </l-tabs>
    `);
    expect(tabpanel('Tab 1').query()!.hasAttribute('tabindex')).toBe(false);
  });

  it('drops the stop when the panel opens with a details disclosure', async () => {
    await mount(`
      <l-tabs>
        <div><button>Tab 1</button><button>Tab 2</button></div>
        <div><details><summary>More detail</summary><p>Body.</p></details></div>
        <div>Content 2</div>
      </l-tabs>
    `);
    expect(tabpanel('Tab 1').query()!.hasAttribute('tabindex')).toBe(false);
  });

  it('keeps the stop for a summary that is not a disclosure control', async () => {
    // Only the first summary child of a details takes focus; anywhere else it is
    // inert content, so the panel still needs its own stop.
    await mount(`
      <l-tabs>
        <div><button>Tab 1</button><button>Tab 2</button></div>
        <div><summary>Not a disclosure</summary></div>
        <div>Content 2</div>
      </l-tabs>
    `);
    expect(tabpanel('Tab 1').query()!.getAttribute('tabindex')).toBe('0');
  });

  it('leaves a tabindex the consumer wrote alone', async () => {
    await mount(`
      <l-tabs>
        <div><button>Tab 1</button><button>Tab 2</button></div>
        <div tabindex="-1">Content 1</div>
        <div>Content 2</div>
      </l-tabs>
    `);
    expect(tabpanel('Tab 1').query()!.getAttribute('tabindex')).toBe('-1');
  });

  it('still manages the tab stop after a detach and reattach', async () => {
    // By then the panel carries our own tabindex; that must not be mistaken for
    // a consumer-authored one and freeze the panel out of the sync.
    await mount(TABS);
    const tabs = el();
    const parent = tabs.parentElement!;
    tabs.remove();
    parent.append(tabs);
    await settle();

    const panel = tabpanel('Tab 1').query()!;
    panel.innerHTML = '<p><a href="#x">A link</a></p>';
    await new Promise((r) => setTimeout(r, 0));
    expect(panel.hasAttribute('tabindex')).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// Children past the last tab
// ---------------------------------------------------------------------------

describe('l-tabs leaves a child past the last tab alone', () => {
  it('keeps a footnote under the panels visible', async () => {
    await mount(`
      <l-tabs>
        <div>
          <button>Account</button>
          <button>Billing</button>
        </div>
        <div>Your account details.</div>
        <div>Total due this month.</div>
        <p>Prices include VAT.</p>
      </l-tabs>
    `);
    expect(host.querySelector('p')!.hasAttribute('hidden')).toBe(false);
    await userEvent.click(tab('Billing'));
    await settle();
    expect(host.querySelector('p')!.hasAttribute('hidden')).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// Find-in-page (hidden="until-found")
// ---------------------------------------------------------------------------

const supportsUntilFound = 'onbeforematch' in HTMLElement.prototype;

/**
 * Reveal the element with this id the way the browser does for find-in-page:
 * fragment navigation runs the same "ancestor revealing" steps, firing
 * `beforematch` on every `hidden="until-found"` ancestor before showing it.
 * Unlike ⌘F, it can be driven from a test.
 */
function navigateToFragment(id: string) {
  location.hash = id;
}

const panelsOf = () => [...host.querySelectorAll<HTMLElement>('[role="tabpanel"]')];

const SEARCHABLE = `
  <l-tabs>
    <div>
      <button aria-selected="true">Account</button>
      <button>Billing</button>
    </div>
    <div>Your account details.</div>
    <div hidden="until-found"><p id="billing-total">Total due this month.</p></div>
  </l-tabs>
`;

describe.runIf(supportsUntilFound)('A reader can find text in a closed tab', () => {
  afterEach(() => history.replaceState(null, '', location.pathname + location.search));

  it('keeps hidden="until-found" that the markup gives a closed panel', async () => {
    await mount(SEARCHABLE);
    expect(panelsOf().map((p) => p.getAttribute('hidden'))).toEqual([null, 'until-found']);
  });

  it('closes the panel that starts open the same way', async () => {
    await mount(SEARCHABLE);
    await userEvent.click(tab('Billing'));
    await settle();
    expect(panelsOf().map((p) => p.getAttribute('hidden'))).toEqual(['until-found', null]);
  });

  it('selects the tab whose panel holds the found text', async () => {
    await mount(SEARCHABLE);
    const change = waitForEvent(el(), 'change');
    navigateToFragment('billing-total');
    const event = (await change) as Event & { index: number };
    await settle();

    expect(event.index).toBe(1);
    expect(tab('Billing', { selected: true }).elements()).toHaveLength(1);
    expect(tab('Account', { selected: false }).elements()).toHaveLength(1);
    expect(el().active).toBe('1');
    expect(panelsOf().map((p) => p.getAttribute('hidden'))).toEqual(['until-found', null]);
  });

  it('keeps the mode when the element is set up again', async () => {
    await mount(SEARCHABLE);
    // A new tab and panel make the element rebuild its tab↔panel pairing.
    const button = document.createElement('button');
    button.textContent = 'Orders';
    host.querySelector('l-tabs > div')!.append(button);
    const panel = document.createElement('div');
    panel.textContent = 'Your orders.';
    el().append(panel);
    await settle();

    expect(panelsOf().map((p) => p.getAttribute('hidden'))).toEqual([
      null,
      'until-found',
      'until-found',
    ]);
  });

  it('leaves the panels plainly hidden when the markup asks for nothing', async () => {
    await mount(TABS);
    expect(panelsOf()[1].getAttribute('hidden')).toBe('');
  });

  it("keeps a disabled tab's panel out of reach of a search", async () => {
    await mount(`
      <l-tabs>
        <div>
          <button aria-selected="true">Account</button>
          <button>Billing</button>
        </div>
        <div>Your account details.</div>
        <div hidden="until-found"><p id="billing-disabled">Total due this month.</p></div>
      </l-tabs>
    `);
    // Disabled after setup, as a framework binding would.
    host.querySelectorAll('button')[1].disabled = true;
    await settle();
    expect(panelsOf()[1].getAttribute('hidden')).toBe('');

    navigateToFragment('billing-disabled');
    await settle();
    expect(tab('Account', { selected: true }).elements()).toHaveLength(1);
    expect(panelsOf()[1].hasAttribute('hidden')).toBe(true);
  });

  it('keeps closed panels out of the accessibility tree (WCAG 4.1.2 / RGAA 10.8)', async () => {
    await mount(SEARCHABLE);
    expect(tabpanel('Billing').elements()).toHaveLength(0);

    const change = waitForEvent(el(), 'change');
    navigateToFragment('billing-total');
    await change;
    await settle();
    expect(tabpanel('Billing').elements()).toHaveLength(1);
    expect(tabpanel('Account').elements()).toHaveLength(0);
  });

  it('moves the tab stop to the tab it selected (WCAG 2.4.3 / RGAA 12.8)', async () => {
    await mount(`
      <l-tabs>
        <div>
          <button aria-selected="true">Account</button>
          <button>Billing</button>
        </div>
        <div><a href="#a">Account link</a></div>
        <div hidden="until-found"><p id="billing-note">Billing note.</p></div>
      </l-tabs>
    `);
    const change = waitForEvent(el(), 'change');
    navigateToFragment('billing-note');
    await change;
    await settle();

    await userEvent.click(document.body);
    await userEvent.tab();
    expect(focused()).toBe('Billing');
  });

  it('moves focus off a panel the search closes (WCAG 2.4.3 / RGAA 12.8)', async () => {
    // The open panel starts with prose, so it takes a tab stop and focus.
    await mount(SEARCHABLE);
    await userEvent.click(tab('Account'));
    await userEvent.tab();
    expect(document.activeElement).toBe(tabpanel('Account').query());

    // Fragment navigation cannot stand in for ⌘F here: right after revealing
    // the target it runs its own focusing steps and moves focus to the page.
    // Find-in-page leaves focus alone, so fire `beforematch` as it does — on
    // the closed panel, bubbling — and leave the rest to the element.
    panelsOf()[1].dispatchEvent(new Event('beforematch', { bubbles: true }));
    await settle();
    expect(tab('Billing', { selected: true }).elements()).toHaveLength(1);
    expect(focused()).toBe('Billing');
  });

  it('keeps a closed panel out of the tab sequence (WCAG 2.4.3 / RGAA 12.8)', async () => {
    // Both panels open with prose, so each would take a tab stop of its own. A
    // closed `until-found` panel keeps its box, which stays focusable: Tab must
    // still go from the open panel straight past the closed one.
    await mount(`
      <l-tabs>
        <div>
          <button aria-selected="true">Account</button>
          <button>Billing</button>
        </div>
        <div>Your account details.</div>
        <div hidden="until-found">Total due this month.</div>
      </l-tabs>
      <input aria-label="After">
    `);
    await userEvent.click(tab('Account'));
    await userEvent.tab();
    expect(document.activeElement).toBe(tabpanel('Account').query());
    await userEvent.tab();
    expect(focused()).toBe('After');
  });

  it('sets aside a tabindex the consumer wrote while its panel is closed (WCAG 2.4.3 / RGAA 12.8)', async () => {
    await mount(`
      <l-tabs>
        <div>
          <button aria-selected="true">Account</button>
          <button>Billing</button>
        </div>
        <div><input aria-label="Account field"></div>
        <div tabindex="0" hidden="until-found">Total due this month.</div>
      </l-tabs>
      <input aria-label="After">
    `);
    await userEvent.click(tab('Account'));
    await userEvent.tab();
    expect(focused()).toBe('Account field');
    await userEvent.tab();
    expect(focused()).toBe('After');

    await userEvent.click(tab('Billing'));
    await settle();
    expect(panelsOf()[1].getAttribute('tabindex')).toBe('0');
  });
});

describe.runIf(!supportsUntilFound)('A browser without hidden="until-found"', () => {
  it('hides the inactive panels with plain hidden', async () => {
    await mount(SEARCHABLE);
    expect(panelsOf()[1].getAttribute('hidden')).toBe('');
  });
});

// ---------------------------------------------------------------------------
// Accessibility
// ---------------------------------------------------------------------------

describe('Accessibility', () => {
  describe('Roles and accessible names', () => {
    it('exposes a tablist role on the first child container (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(TABS);
      expect(tablist().elements()).toHaveLength(1);
    });

    it('exposes tab roles for every button in the tablist (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(TABS);
      expect(tab('Tab 1').elements()).toHaveLength(1);
      expect(tab('Tab 2').elements()).toHaveLength(1);
    });

    it('exposes tabpanel roles for every content child (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(TABS);
      // Panels are named via aria-labelledby → their accessible name is the tab label
      expect(tabpanel('Tab 1').elements()).toHaveLength(1);
    });

    it('wires each tab to its panel via aria-controls and aria-labelledby (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(TABS);
      const firstTab = el().querySelectorAll<HTMLElement>('[role="tab"]')[0];
      const firstPanel = el().querySelectorAll<HTMLElement>('[role="tabpanel"]')[0];
      expect(firstTab.getAttribute('aria-controls')).toBe(firstPanel.id);
      expect(firstPanel.getAttribute('aria-labelledby')).toBe(firstTab.id);
    });

    it('exposes the orientation on the tablist and follows the attribute (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(TABS);
      expect(tablist().element().getAttribute('aria-orientation')).toBe('horizontal');

      el().orientation = 'vertical';
      await settle();
      expect(tablist().element().getAttribute('aria-orientation')).toBe('vertical');
    });

    it('keeps the name an author gives the tablist (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(`
        <l-tabs>
          <div aria-label="Settings">
            <button>Tab 1</button>
            <button>Tab 2</button>
          </div>
          <div>Content 1</div>
          <div>Content 2</div>
        </l-tabs>
      `);
      expect(page.getByRole('tablist', { name: 'Settings' }).elements()).toHaveLength(1);
    });

    it('hides the inactive panels with the hidden attribute (WCAG 4.1.2 / RGAA 10.8)', async () => {
      await mount(TABS);
      const panels = [...host.querySelectorAll<HTMLElement>('[role="tabpanel"]')];
      expect(panels.map((p) => p.hidden)).toEqual([false, true]);
    });

    it('reflects aria-selected on the active tab and clears it on the others (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(TABS);
      // Tab 1 selected by default
      expect(tab('Tab 1', { selected: true }).elements()).toHaveLength(1);
      expect(tab('Tab 2', { selected: false }).elements()).toHaveLength(1);
      // Click Tab 2 — selection moves
      await userEvent.click(tab('Tab 2'));
      await settle();
      expect(tab('Tab 1', { selected: false }).elements()).toHaveLength(1);
      expect(tab('Tab 2', { selected: true }).elements()).toHaveLength(1);
    });
  });

  describe('Keyboard interaction (APG tabs pattern)', () => {
    it('ArrowRight selects the next tab with automatic activation (WCAG 2.1.1 / RGAA 7.3)', async () => {
      await mount(THREE_TABS);
      await userEvent.click(tab('Tab 1'));
      await settle();
      const changed = waitForEvent(el(), 'change');
      await userEvent.keyboard('{ArrowRight}');
      await changed;
      await settle();
      expect(tab('Tab 2', { selected: true }).elements()).toHaveLength(1);
    });

    it('ArrowLeft selects the previous tab with automatic activation (WCAG 2.1.1 / RGAA 7.3)', async () => {
      await mount(THREE_TABS);
      await userEvent.click(tab('Tab 3'));
      await settle();
      const changed = waitForEvent(el(), 'change');
      await userEvent.keyboard('{ArrowLeft}');
      await changed;
      await settle();
      expect(tab('Tab 2', { selected: true }).elements()).toHaveLength(1);
    });

    it('arrow navigation wraps around at the ends (WCAG 2.1.1 / RGAA 7.3)', async () => {
      await mount(THREE_TABS);
      // Wrap forward: Tab 3 → Tab 1
      await userEvent.click(tab('Tab 3'));
      await settle();
      const changed1 = waitForEvent(el(), 'change');
      await userEvent.keyboard('{ArrowRight}');
      await changed1;
      await settle();
      expect(tab('Tab 1', { selected: true }).elements()).toHaveLength(1);
      // Wrap backward: Tab 1 → Tab 3
      const changed2 = waitForEvent(el(), 'change');
      await userEvent.keyboard('{ArrowLeft}');
      await changed2;
      await settle();
      expect(tab('Tab 3', { selected: true }).elements()).toHaveLength(1);
    });

    it('Home selects the first tab; End selects the last tab (WCAG 2.1.1 / RGAA 7.3)', async () => {
      await mount(THREE_TABS);
      await userEvent.click(tab('Tab 2'));
      await settle();
      // End → Tab 3
      const changed1 = waitForEvent(el(), 'change');
      await userEvent.keyboard('{End}');
      await changed1;
      await settle();
      expect(tab('Tab 3', { selected: true }).elements()).toHaveLength(1);
      // Home → Tab 1
      const changed2 = waitForEvent(el(), 'change');
      await userEvent.keyboard('{Home}');
      await changed2;
      await settle();
      expect(tab('Tab 1', { selected: true }).elements()).toHaveLength(1);
    });

    it('fires change with index and name on every keyboard selection (WCAG 2.1.1 / RGAA 7.3)', async () => {
      await mount(TABS);
      await userEvent.click(tab('Tab 1'));
      await settle();
      const events: Array<{ index: number; name: string | null }> = [];
      el().addEventListener('change', (e) => {
        events.push({ index: e.index, name: e.name });
      });
      const changed = waitForEvent(el(), 'change');
      await userEvent.keyboard('{ArrowRight}');
      await changed;
      await settle();
      expect(events).toHaveLength(1);
      expect(events[0]).toEqual({ index: 1, name: null });
    });
  });

  describe('Focus management', () => {
    const FRAMED = `<input aria-label="Before" />${THREE_TABS}`;
    const before = () => page.getByRole('textbox', { name: 'Before' });

    it('the tablist is a single Tab stop, entered on the selected tab (WCAG 2.4.3 / RGAA 12.8)', async () => {
      await mount(FRAMED);
      await userEvent.click(before());
      await userEvent.tab();
      expect(focused()).toBe('Tab 1');
      // The next Tab leaves the tablist for the open panel, not for Tab 2.
      await userEvent.tab();
      expect(document.activeElement).toBe(tabpanel('Tab 1').query());
      await userEvent.click(tab('Tab 2'));
      await settle();
      await userEvent.click(before());
      await userEvent.tab();
      expect(focused()).toBe('Tab 2');
    });

    it('enters on the tab a script selected, not the last focused one (WCAG 2.4.3 / RGAA 12.8)', async () => {
      await mount(FRAMED);
      await userEvent.click(tab('Tab 1'));
      await settle();
      el().active = '2';
      await settle();
      await userEvent.click(before());
      await userEvent.tab();
      expect(focused()).toBe('Tab 3');
    });

    it('clicking a tab moves focus to that tab (selection follows focus) (WCAG 2.4.3 / RGAA 12.8)', async () => {
      await mount(TABS);
      await userEvent.click(tab('Tab 2'));
      await settle();
      expect(document.activeElement?.textContent?.trim()).toBe('Tab 2');
    });

    it('the active panel is focusable (tabindex="0") when its content is not (WCAG 2.4.3 / RGAA 12.8)', async () => {
      await mount(TABS);
      const panels = el().querySelectorAll<HTMLElement>('[role="tabpanel"]');
      // These panels are plain text, so nothing inside them takes a tab stop and
      // the panel needs one of its own for Tab to reach the content at all.
      expect(panels[0].getAttribute('tabindex')).toBe('0');
      // Inactive panel is still in the DOM but hidden
      expect(panels[1].hidden).toBe(true);
    });
  });
});
