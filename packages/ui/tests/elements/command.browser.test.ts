import { afterEach, describe, expect, it } from 'vite-plus/test';
import { page } from 'vite-plus/test/browser/context';
import '../../src/elements/command/index.js';
import '../../src/elements/dialog/index.js';
import type { Command, CommandSelectEvent } from '../../src/elements/command/command.js';
import type { CommandItem } from '../../src/elements/command-item/command-item.js';
import type { Kbd } from '../../src/elements/kbd/kbd.js';
import { userEvent } from './support/user-event.js';
import { waitForEvent } from './support/events.js';
import { deepActiveElement } from './support/a11y.js';
import { waitUntil } from './support/timing.js';

// Drives l-command like a person — typing in the search input, arrowing,
// pressing Enter or clicking a row — and asserts what they, or their screen
// reader, observe: which rows are shown, which one is active, the event the app
// receives, where focus is. Shadow DOM host; the rows and groups are the
// page's own light-DOM nodes.

let host: HTMLElement;

afterEach(() => host?.remove());

async function mount(html: string): Promise<Command> {
  host = document.createElement('div');
  host.innerHTML = html;
  document.body.append(host);
  await customElements.whenDefined('l-command');
  const el = host.querySelector<Command>('l-command')!;
  await settle(el);
  return el;
}

/** The list re-reads its rows on a microtask (MutationObserver), then renders. */
async function settle(el: Command) {
  await new Promise((r) => setTimeout(r, 0));
  await el.updateComplete;
}

const FIXTURE = `
  <l-command label="Search the app" placeholder="Search…">
    <l-command-group label="Pages">
      <l-command-item value="/organizations">Organizations</l-command-item>
      <l-command-item value="/contacts">Contacts</l-command-item>
      <l-command-item value="/invoices" disabled>Invoices</l-command-item>
      <l-command-item value="/quotes">Quotes</l-command-item>
    </l-command-group>
    <l-command-group label="Theme">
      <l-command-item value="dark" keywords="night mode">Dark mode</l-command-item>
      <l-command-item value="light">Light mode</l-command-item>
    </l-command-group>
  </l-command>
`;

const input = () => page.getByRole('combobox', { name: 'Search the app' });
const option = (name: string) => page.getByRole('option', { name, exact: true });
const shownOptions = () =>
  page
    .getByRole('option')
    .elements()
    .map((o: Element) => (o as CommandItem).label);
const activeOption = () =>
  (input().element() as HTMLInputElement).ariaActiveDescendantElement as CommandItem | null;

async function typeQuery(el: Command, text: string) {
  await userEvent.click(input());
  await userEvent.keyboard(text);
  await settle(el);
}

// ---------------------------------------------------------------------------
// Filtering
// ---------------------------------------------------------------------------

describe('A user narrows the list by typing', () => {
  it('shows every row before anything is typed', async () => {
    await mount(FIXTURE);
    expect(shownOptions()).toEqual([
      'Organizations',
      'Contacts',
      'Invoices',
      'Quotes',
      'Dark mode',
      'Light mode',
    ]);
  });

  it('keeps only the rows whose label holds every typed word, case and accents aside', async () => {
    const el = await mount(FIXTURE);
    await typeQuery(el, 'CONTA');
    expect(shownOptions()).toEqual(['Contacts']);
  });

  it('matches the keywords of a row, which are never shown', async () => {
    const el = await mount(FIXTURE);
    await typeQuery(el, 'night');
    expect(shownOptions()).toEqual(['Dark mode']);
    expect(option('Dark mode').element().textContent).not.toContain('night');
  });

  it('hides a group none of whose rows matches', async () => {
    const el = await mount(FIXTURE);
    await typeQuery(el, 'mode');
    expect(page.getByRole('group', { name: 'Pages' }).query()).toBeNull();
    expect(page.getByRole('group', { name: 'Theme' }).query()).not.toBeNull();
  });

  it('says "No results", or the app’s own text, when nothing matches', async () => {
    const el = await mount(FIXTURE);
    await typeQuery(el, 'zzz');
    const empty = el.shadowRoot!.querySelector<HTMLElement>('[part="empty"]')!;
    expect(empty.checkVisibility()).toBe(true);
    expect(empty.querySelector('slot')!.textContent).toContain('No results');
  });

  it('filters when the app sets `query`', async () => {
    const el = await mount(FIXTURE);
    el.query = 'quo';
    await settle(el);
    expect(shownOptions()).toEqual(['Quotes']);
  });

  it('applies a custom `filter`', async () => {
    const el = await mount(FIXTURE);
    el.filter = (item, query) => item.value.startsWith(query);
    await typeQuery(el, '/c');
    expect(shownOptions()).toEqual(['Contacts']);
  });

  it('filters again at once when the app swaps the `filter`', async () => {
    const el = await mount(FIXTURE);
    el.query = 'c';
    await settle(el);
    expect(shownOptions()).toEqual(['Contacts', 'Invoices']);
    el.filter = (item, query) => item.value.startsWith(`/${query}`);
    await settle(el);
    expect(shownOptions()).toEqual(['Contacts']);
  });
});

describe('The list follows its rows and its query', () => {
  const MANY = `<l-command label="Search the app">${Array.from(
    { length: 40 },
    (_, i) => `<l-command-item>Item ${i}</l-command-item>`,
  ).join('')}</l-command>`;

  it('scrolls back to the first match when the query changes', async () => {
    const el = await mount(MANY);
    await userEvent.click(input());
    await userEvent.keyboard('{ArrowUp}');
    const list = el.shadowRoot!.querySelector<HTMLElement>('[part="list"]')!;
    await waitUntil(() => list.scrollTop > 0);
    await userEvent.keyboard('i');
    await settle(el);
    expect(activeOption()?.label).toBe('Item 0');
    expect(activeOption()!.getBoundingClientRect().top).toBeGreaterThanOrEqual(
      list.getBoundingClientRect().top,
    );
  });

  it('stays where the user scrolled when the app passes a new `filter`', async () => {
    const el = await mount(MANY);
    await userEvent.click(input());
    await userEvent.keyboard('{ArrowUp}');
    const list = el.shadowRoot!.querySelector<HTMLElement>('[part="list"]')!;
    await waitUntil(() => list.scrollTop > 0);
    const scrolled = list.scrollTop;
    el.filter = () => true;
    await settle(el);
    expect(list.scrollTop).toBe(scrolled);
  });

  it('shows every row again when the app removes `query`', async () => {
    const el = await mount(FIXTURE);
    el.setAttribute('query', 'quo');
    await settle(el);
    expect(shownOptions()).toEqual(['Quotes']);
    el.removeAttribute('query');
    await settle(el);
    expect(el.query).toBe('');
    expect(shownOptions()).toHaveLength(6);
  });

  it('filters again when the app sets the `keywords` property of a row', async () => {
    const el = await mount(FIXTURE);
    const row = option('Quotes').element() as CommandItem;
    await typeQuery(el, 'estimate');
    expect(shownOptions()).toEqual([]);
    row.keywords = 'estimate';
    await settle(el);
    expect(shownOptions()).toEqual(['Quotes']);
  });

  it('hands a new `value` to a custom `filter`', async () => {
    const el = await mount(FIXTURE);
    const row = option('Quotes').element() as CommandItem;
    el.filter = (item, query) => item.value.startsWith(query);
    await typeQuery(el, '/estimates');
    expect(shownOptions()).toEqual([]);
    row.value = '/estimates';
    await settle(el);
    expect(shownOptions()).toEqual(['Quotes']);
  });

  it('matches nothing on the keywords of a row that lost them', async () => {
    const el = await mount(FIXTURE);
    option('Dark mode').element().removeAttribute('keywords');
    await settle(el);
    await typeQuery(el, 'null');
    expect(shownOptions()).toEqual([]);
  });

  it('separates a group from the ungrouped rows above it, not from the top of the list', async () => {
    await mount(`
      <l-command label="Search the app">
        <l-command-item>Home</l-command-item>
        <l-command-group label="Pages"><l-command-item>Contacts</l-command-item></l-command-group>
      </l-command>`);
    const group = () => page.getByRole('group', { name: 'Pages' }).element();
    expect(group().matches(':state(divided)')).toBe(true);
    host.remove();
    await mount(FIXTURE);
    expect(group().matches(':state(divided)')).toBe(false);
  });
});

describe('Rows the server already matched', () => {
  it('stay shown in a `no-filter` group while the other groups filter', async () => {
    const el = await mount(`
      <l-command label="Search the app">
        <l-command-group label="Results" no-filter>
          <l-command-item value="org-42">Durand &amp; Fils</l-command-item>
        </l-command-group>
        <l-command-group label="Pages">
          <l-command-item>Organizations</l-command-item>
          <l-command-item>Contacts</l-command-item>
        </l-command-group>
      </l-command>`);
    await typeQuery(el, 'FR-42');
    expect(shownOptions()).toEqual(['Durand & Fils']);
  });

  it('stay shown when the row itself is `no-filter`', async () => {
    const el = await mount(`
      <l-command label="Search the app">
        <l-command-item>Contacts</l-command-item>
        <l-command-item no-filter>Clear recent items</l-command-item>
      </l-command>`);
    await typeQuery(el, 'zzz');
    expect(shownOptions()).toEqual(['Clear recent items']);
  });

  it('are all shown when the whole list is `no-filter`', async () => {
    const el = await mount(`
      <l-command label="Search the app" no-filter>
        <l-command-item>Contacts</l-command-item>
        <l-command-item>Quotes</l-command-item>
      </l-command>`);
    await typeQuery(el, 'zzz');
    expect(shownOptions()).toEqual(['Contacts', 'Quotes']);
  });

  it('can arrive after typing: the new rows are filtered and the first becomes active', async () => {
    const el = await mount(`<l-command label="Search the app"></l-command>`);
    await typeQuery(el, 'dur');
    const results = document.createElement('l-command-item');
    results.textContent = 'Durand & Fils';
    const other = document.createElement('l-command-item');
    other.textContent = 'Meyer GmbH';
    el.append(other, results);
    await settle(el);
    expect(shownOptions()).toEqual(['Durand & Fils']);
    expect(activeOption()?.label).toBe('Durand & Fils');
  });

  describe('rendered by the app for each query', () => {
    /** The app puts its new results above the row that was the first match. */
    async function replaceResults(el: Command) {
      const better = document.createElement('l-command-item');
      better.textContent = 'Durand & Fils';
      el.prepend(better);
      await settle(el);
    }
    const LIST = `
      <l-command label="Search the app" no-filter>
        <l-command-item>Contacts</l-command-item>
        <l-command-item>Quotes</l-command-item>
      </l-command>`;

    it('make their first row active, also when an old row is still among them', async () => {
      const el = await mount(LIST);
      await typeQuery(el, 'du');
      expect(activeOption()?.label).toBe('Contacts');
      await replaceResults(el);
      expect(activeOption()?.label).toBe('Durand & Fils');
    });

    it('leave the active row alone once the user moved to it', async () => {
      const el = await mount(LIST);
      await typeQuery(el, 'du');
      await userEvent.keyboard('{ArrowDown}');
      await replaceResults(el);
      expect(activeOption()?.label).toBe('Quotes');
    });
  });
});

describe('While results load', () => {
  it('shows a "Loading" row, marks the list busy, and holds the empty state back', async () => {
    const el = await mount(`
      <l-command label="Search the app" loading>
        <l-command-item>Contacts</l-command-item>
      </l-command>`);
    await typeQuery(el, 'zzz');
    const root = el.shadowRoot!;
    expect(root.querySelector('[part="loading"]')?.textContent).toContain('Loading');
    expect(root.querySelector('[role="listbox"]')!.getAttribute('aria-busy')).toBe('true');
    expect(root.querySelector<HTMLElement>('[part="empty"]')!.checkVisibility()).toBe(false);
  });

  it('keeps the rows already there selectable', async () => {
    const el = await mount(`
      <l-command label="Search the app" loading>
        <l-command-item value="contacts">Contacts</l-command-item>
      </l-command>`);
    const selected = waitForEvent(el, 'select');
    await userEvent.click(option('Contacts'));
    expect(((await selected) as CommandSelectEvent).value).toBe('contacts');
  });

  it('tells the app what is typed through a typed `input` event', async () => {
    const el = await mount(FIXTURE);
    const queries: string[] = [];
    let untyped = 0;
    el.addEventListener('input', (e) => {
      if ('query' in e) queries.push((e as { query: string }).query);
      else untyped += 1;
    });
    await typeQuery(el, 'ab');
    expect(queries).toEqual(['a', 'ab']);
    expect(untyped).toBe(0);
  });
});

// ---------------------------------------------------------------------------
// Choosing a command
// ---------------------------------------------------------------------------

describe('A user chooses a command', () => {
  it('runs the active row with Enter, the first match by default', async () => {
    const el = await mount(FIXTURE);
    const selected = waitForEvent(el, 'select');
    await typeQuery(el, 'quo');
    await userEvent.keyboard('{Enter}');
    const event = (await selected) as CommandSelectEvent;
    expect(event.value).toBe('/quotes');
    expect(event.item.label).toBe('Quotes');
  });

  it('runs the row once while Enter is held', async () => {
    const el = await mount(FIXTURE);
    let runs = 0;
    el.addEventListener('select', () => (runs += 1));
    await userEvent.click(input());
    await userEvent.keyboard('{Enter>4/}');
    expect(runs).toBe(1);
  });

  it('runs a row on click, the event reaching a listener on that row', async () => {
    const el = await mount(FIXTURE);
    const row = option('Dark mode').element();
    const onRow = waitForEvent(row, 'select');
    await userEvent.click(row);
    expect(((await onRow) as CommandSelectEvent).value).toBe('dark');
    expect(el.query).toBe('');
  });

  it('never makes a disabled row the active one when it is clicked', async () => {
    const el = await mount(FIXTURE);
    let selected = false;
    el.addEventListener('select', () => (selected = true));
    await userEvent.click(input());
    // `force`: the row is aria-disabled, which the test runner would wait on.
    await userEvent.click(option('Invoices'), { force: true });
    await settle(el);
    expect(selected).toBe(false);
    expect(activeOption()?.label).not.toBe('Invoices');
  });

  it('moves the active row on when the app disables it', async () => {
    const el = await mount(FIXTURE);
    expect(activeOption()?.label).toBe('Organizations');
    option('Organizations').element().setAttribute('disabled', '');
    await settle(el);
    expect(activeOption()?.label).toBe('Contacts');
  });

  it('defaults `value` to the row text', async () => {
    const el = await mount(`
      <l-command label="Search the app">
        <l-command-item><span slot="prefix" aria-hidden="true">#</span>  Contacts  </l-command-item>
      </l-command>`);
    const selected = waitForEvent(el, 'select');
    await userEvent.click(option('Contacts'));
    expect(((await selected) as CommandSelectEvent).value).toBe('Contacts');
  });

  it('does nothing when a disabled row is clicked', async () => {
    const el = await mount(FIXTURE);
    let fired = false;
    el.addEventListener('select', () => (fired = true));
    await userEvent.click(option('Invoices'), { force: true });
    await settle(el);
    expect(fired).toBe(false);
  });

  it('keeps focus in the search input after a click on a row', async () => {
    const el = await mount(FIXTURE);
    await userEvent.click(input());
    await userEvent.click(option('Contacts'));
    expect(deepActiveElement()).toBe(el.shadowRoot!.querySelector('input'));
  });

  it('clears the query and makes the first row active again on `reset()`', async () => {
    const el = await mount(FIXTURE);
    await typeQuery(el, 'quo');
    el.reset();
    await settle(el);
    expect((input().element() as HTMLInputElement).value).toBe('');
    expect(shownOptions()).toHaveLength(6);
    expect(activeOption()?.label).toBe('Organizations');
  });
});

describe('Inside an l-dialog, the ⌘K palette recipe', () => {
  const DIALOG = `
    <button commandfor="palette" command="--show">Search</button>
    <l-dialog id="palette" title="Search" without-header style="--show-duration: 0ms; --hide-duration: 0ms">
      <l-command label="Search the app" autofocus>
        <l-command-item>Contacts</l-command-item>
        <l-command-item>Quotes</l-command-item>
      </l-command>
    </l-dialog>`;

  async function open() {
    const el = await mount(DIALOG);
    const dialog = host.querySelector<HTMLElement & { open: boolean }>('l-dialog')!;
    const shown = waitForEvent(dialog, 'after-show');
    await userEvent.click(page.getByRole('button', { name: 'Search' }));
    await shown;
    await settle(el);
    return { el, dialog };
  }

  it('puts focus in the search input of a dialog added to the page already open', async () => {
    // As a framework does: the whole tree is built, then inserted.
    const dialog = document.createElement('l-dialog') as HTMLElement & { open: boolean };
    dialog.title = 'Search';
    dialog.innerHTML = '<l-command label="Search the app" autofocus></l-command>';
    dialog.open = true;
    host = document.createElement('div');
    host.append(dialog);
    document.body.append(host);
    await settle(host.querySelector<Command>('l-command')!);
    expect(deepActiveElement()).toBe(input().element());
  });

  it('puts focus in the search input when the dialog opens, with `autofocus` on l-command', async () => {
    const { el } = await open();
    expect(deepActiveElement()).toBe(el.shadowRoot!.querySelector('input'));
  });

  it('clears the query on a first Escape and closes the dialog on the second', async () => {
    const { el, dialog } = await open();
    await userEvent.keyboard('quo');
    await settle(el);
    await userEvent.keyboard('{Escape}');
    await settle(el);
    expect(dialog.open).toBe(true);
    expect(el.query).toBe('');
    expect(shownOptions()).toEqual(['Contacts', 'Quotes']);

    const hidden = waitForEvent(dialog, 'after-hide');
    await userEvent.keyboard('{Escape}');
    await hidden;
    expect(dialog.open).toBe(false);
  });

  it('closes the dialog once a row is chosen', async () => {
    const { dialog } = await open();
    const hidden = waitForEvent(dialog, 'after-hide');
    await userEvent.keyboard('{Enter}');
    await hidden;
    expect(dialog.open).toBe(false);
  });

  it('keeps the dialog open when the app prevents `select`', async () => {
    const { el, dialog } = await open();
    el.addEventListener('select', (event) => event.preventDefault());
    const selected = waitForEvent(el, 'select');
    await userEvent.keyboard('{Enter}');
    await selected;
    await settle(el);
    expect(dialog.open).toBe(true);
  });

  it('starts the next opening from an empty query, however the dialog closed', async () => {
    const { el, dialog } = await open();
    await userEvent.keyboard('quo');
    await settle(el);
    const hidden = waitForEvent(dialog, 'after-hide');
    dialog.open = false;
    await hidden;
    const shown = waitForEvent(dialog, 'after-show');
    dialog.open = true;
    await shown;
    await settle(el);
    expect((input().element() as HTMLInputElement).value).toBe('');
    expect(shownOptions()).toEqual(['Contacts', 'Quotes']);
    expect(activeOption()?.label).toBe('Contacts');
  });
});

describe('A row’s keyboard shortcut', () => {
  // `Mod` is ⌘ on Apple platforms, Ctrl elsewhere: the tests press whichever
  // the browser they run in expects.
  const APPLE = /Mac|iPhone|iPad/.test(navigator.platform);
  const MOD = APPLE ? 'Meta' : 'Control';
  const SHORTCUTS = `
    <input aria-label="Notes">
    <l-command label="Search the app">
      <l-command-item value="new-quote" shortcut="Mod+E">New quote</l-command-item>
      <l-command-item value="archive" shortcut="Mod+Shift+A" disabled>Archive</l-command-item>
      <l-command-item value="go" shortcut="G">Go to page</l-command-item>
    </l-command>`;

  const row = (name: string) => option(name).element() as CommandItem;
  const keys = (item: CommandItem) => item.shadowRoot!.querySelector('[part="shortcut"]') as Kbd;
  // What the l-kbd draws, without its spoken text.
  const shown = async (item: CommandItem) => {
    const kbd = keys(item);
    await kbd.updateComplete;
    return kbd.shadowRoot!.querySelector('[aria-hidden="true"]')!.textContent.replace(/\s+/g, '');
  };

  it('does not run a row of a hidden group', async () => {
    const el = await mount(`
      <input aria-label="Notes">
      <l-command label="Search the app">
        <l-command-group label="Admin" hidden>
          <l-command-item value="users" shortcut="Mod+U">Users</l-command-item>
        </l-command-group>
      </l-command>`);
    let selected = false;
    el.addEventListener('select', () => (selected = true));
    await userEvent.click(page.getByRole('textbox', { name: 'Notes' }));
    await userEvent.keyboard(`{${MOD}>}u{/${MOD}}`);
    await settle(el);
    expect(selected).toBe(false);
  });

  it('shows the keys of the platform in an l-kbd after the label', async () => {
    await mount(SHORTCUTS);
    expect(keys(row('New quote')).localName).toBe('l-kbd');
    expect(await shown(row('New quote'))).toBe(APPLE ? '⌘E' : 'Ctrl+E');
    expect(await shown(row('Archive'))).toBe(APPLE ? '⇧⌘A' : 'Ctrl+Shift+A');
  });

  it('tells assistive tech the keys, and leaves them out of the row’s name', async () => {
    await mount(SHORTCUTS);
    await keys(row('New quote')).updateComplete;
    expect(keys(row('New quote')).getAttribute('aria-hidden')).toBe('true');
    await expect
      .element(page.getByRole('option', { name: 'New quote', exact: true }))
      .toBeInTheDocument();
    expect(row('New quote').getAttribute('aria-keyshortcuts')).toBe(`${MOD}+E`);
    expect(row('Archive').getAttribute('aria-keyshortcuts')).toBe(
      APPLE ? 'Shift+Meta+A' : 'Control+Shift+A',
    );
  });

  it('runs the row when its keys are pressed anywhere on the page', async () => {
    const el = await mount(SHORTCUTS);
    const selected = waitForEvent(el, 'select') as Promise<CommandSelectEvent>;
    await userEvent.keyboard(`{${MOD}>}e{/${MOD}}`);
    expect((await selected).value).toBe('new-quote');
  });

  it('ignores the keys of a disabled row', async () => {
    const el = await mount(SHORTCUTS);
    const seen: string[] = [];
    el.addEventListener('select', (e) => seen.push(e.value));
    await userEvent.keyboard(`{${MOD}>}{Shift>}a{/Shift}{/${MOD}}`);
    await settle(el);
    expect(seen).toEqual([]);
  });

  it('leaves a key without ⌘, Ctrl or Alt to the text field being typed in', async () => {
    const el = await mount(SHORTCUTS);
    const seen: string[] = [];
    el.addEventListener('select', (e) => seen.push(e.value));
    await userEvent.click(page.getByRole('textbox', { name: 'Notes' }));
    await userEvent.keyboard('g');
    await userEvent.click(input());
    await userEvent.keyboard('g');
    await settle(el);
    expect(seen).toEqual([]);
    (document.activeElement as HTMLElement | null)?.blur();
    await userEvent.keyboard('g');
    await settle(el);
    expect(seen).toEqual(['go']);
  });

  it('runs a row whose keys hold an arrow or Enter with a modifier, from the search input', async () => {
    const el = await mount(`
      <l-command label="Search the app">
        <l-command-item value="first">First</l-command-item>
        <l-command-item value="duplicate" shortcut="Alt+Shift+ArrowDown">Duplicate line</l-command-item>
        <l-command-item value="run" shortcut="Control+Enter">Run in terminal</l-command-item>
      </l-command>`);
    const seen: string[] = [];
    el.addEventListener('select', (e) => seen.push(e.value));
    await userEvent.click(input());
    await userEvent.keyboard('{Alt>}{Shift>}{ArrowDown}{/Shift}{/Alt}');
    await userEvent.keyboard('{Control>}{Enter}{/Control}');
    await settle(el);
    expect(seen).toEqual(['duplicate', 'run']);
    expect(activeOption()?.label).toBe('First');
  });

  it('stays quiet behind a modal dialog the list is not in', async () => {
    const el = await mount(`${SHORTCUTS}
      <l-dialog title="Delete the quote?" open style="--show-duration: 0ms; --hide-duration: 0ms">
        <button autofocus>Delete</button>
      </l-dialog>`);
    const seen: string[] = [];
    el.addEventListener('select', (e) => seen.push(e.value));
    const button = host.querySelector('l-dialog button');
    await waitUntil(() => document.activeElement === button);
    await userEvent.keyboard(`{${MOD}>}e{/${MOD}}`);
    await settle(el);
    expect(seen).toEqual([]);
  });

  it('still runs from a fullscreen element the list is not in', async () => {
    const el = await mount(`<div id="panel"><input aria-label="Editor"></div>${SHORTCUTS}`);
    const panel = host.querySelector('#panel')!;
    const seen: string[] = [];
    el.addEventListener('select', (e) => seen.push(e.value));
    panel.addEventListener('click', () => void panel.requestFullscreen(), { once: true });
    await userEvent.click(page.getByRole('textbox', { name: 'Editor' }));
    await waitUntil(() => document.fullscreenElement === panel);
    expect(document.fullscreenElement).toBe(panel);
    await userEvent.keyboard(`{${MOD}>}e{/${MOD}}`);
    await document.exitFullscreen();
    expect(seen).toEqual(['new-quote']);
  });

  it('drops its keys when the app removes `shortcut`', async () => {
    const el = await mount(SHORTCUTS);
    const seen: string[] = [];
    el.addEventListener('select', (e) => seen.push(e.value));
    const item = row('New quote');
    item.removeAttribute('shortcut');
    await settle(el);
    expect(keys(item)).toBeNull();
    expect(item.hasAttribute('aria-keyshortcuts')).toBe(false);
    await userEvent.keyboard(`{${MOD}>}e{/${MOD}}`);
    expect(seen).toEqual([]);
  });

  it('stops listening once the list leaves the page', async () => {
    const el = await mount(SHORTCUTS);
    const seen: string[] = [];
    el.addEventListener('select', (e) => seen.push(e.value));
    el.remove();
    await userEvent.keyboard(`{${MOD}>}e{/${MOD}}`);
    expect(seen).toEqual([]);
  });

  it('closes the dialog it sits in, like a click on the row', async () => {
    const el = await mount(`
      <l-dialog title="Search" without-header open style="--show-duration: 0ms; --hide-duration: 0ms">
        <l-command label="Search the app" autofocus>
          <l-command-item shortcut="Mod+E">New quote</l-command-item>
        </l-command>
      </l-dialog>`);
    const dialog = el.closest<HTMLElement & { open: boolean }>('l-dialog')!;
    await settle(el);
    const hidden = waitForEvent(dialog, 'after-hide');
    await userEvent.keyboard(`{${MOD}>}e{/${MOD}}`);
    await hidden;
    expect(dialog.open).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// Accessibility
// ---------------------------------------------------------------------------

describe('A row’s action', () => {
  // A "Recent" row of a command palette: its action removes the row from the
  // history, with a click or Shift+Backspace on the active row.
  const ACTIONS = `
    <button>Before</button>
    <l-command label="Search the app">
      <l-command-item value="diff">git: diff<span slot="action" data-shortcut="Shift+Backspace">Remove from history</span></l-command-item>
      <l-command-item value="reload">workspace: reload<span slot="action" data-shortcut="Shift+Backspace">Remove from history</span></l-command-item>
      <l-command-item value="pull">git: pull</l-command-item>
    </l-command>`;

  const actionOf = (name: string) =>
    option(name).element().querySelector<HTMLElement>('[slot="action"]')!;
  /** Each action removes its row, as a history list would. */
  function removeOnAction(el: Command) {
    const removed: string[] = [];
    for (const action of el.querySelectorAll<HTMLElement>('[slot="action"]')) {
      action.addEventListener('click', () => {
        const item = action.closest('l-command-item') as CommandItem;
        removed.push(item.value);
        item.remove();
      });
    }
    return removed;
  }

  it('runs the action on a click, without choosing the row', async () => {
    const el = await mount(ACTIONS);
    const removed = removeOnAction(el);
    let selected = false;
    el.addEventListener('select', () => (selected = true));
    await userEvent.click(input());
    await userEvent.click(actionOf('git: diff'));
    await settle(el);
    expect(removed).toEqual(['diff']);
    expect(selected).toBe(false);
    expect(deepActiveElement()).toBe(el.shadowRoot!.querySelector('input'));
  });

  it('runs the active row’s action with its key from the search input', async () => {
    const el = await mount(ACTIONS);
    const removed = removeOnAction(el);
    await userEvent.click(input());
    await userEvent.keyboard('{ArrowDown}{Shift>}{Backspace}{/Shift}');
    await settle(el);
    expect(removed).toEqual(['reload']);
  });

  it('does nothing with the key on a row that has no action, or outside the input', async () => {
    const el = await mount(ACTIONS);
    const removed = removeOnAction(el);
    await userEvent.click(input());
    await userEvent.keyboard('{ArrowDown}{ArrowDown}{Shift>}{Backspace}{/Shift}');
    await userEvent.click(page.getByRole('button', { name: 'Before' }));
    await userEvent.keyboard('{Shift>}{Backspace}{/Shift}');
    await settle(el);
    expect(removed).toEqual([]);
  });

  it('moves the active row to the one that took its place', async () => {
    const el = await mount(ACTIONS);
    removeOnAction(el);
    await userEvent.click(input());
    await userEvent.keyboard('{ArrowDown}{Shift>}{Backspace}{/Shift}');
    await settle(el);
    expect(activeOption()?.label).toBe('git: pull');
  });

  it('never chooses the row, even when the action takes itself away', async () => {
    const el = await mount(ACTIONS);
    for (const action of el.querySelectorAll('[slot="action"]')) {
      action.addEventListener('click', () => action.remove());
    }
    let selected = false;
    el.addEventListener('select', () => (selected = true));
    await userEvent.click(input());
    await userEvent.click(actionOf('git: diff'));
    await userEvent.keyboard('{ArrowDown}{Shift>}{Backspace}{/Shift}');
    await settle(el);
    expect(el.querySelectorAll('[slot="action"]')).toHaveLength(0);
    expect(selected).toBe(false);
  });

  it('does the same when the action is clicked', async () => {
    const el = await mount(ACTIONS);
    removeOnAction(el);
    await userEvent.click(input());
    await userEvent.click(actionOf('workspace: reload'));
    await settle(el);
    expect(activeOption()?.label).toBe('git: pull');
  });

  it('does not run the action of a disabled row', async () => {
    const el = await mount(`
      <l-command label="Search the app">
        <l-command-item value="diff" disabled>git: diff<span slot="action" data-shortcut="Shift+Backspace">Remove from history</span></l-command-item>
        <l-command-item value="pull">git: pull</l-command-item>
      </l-command>`);
    const removed = removeOnAction(el);
    const heard: string[] = [];
    el.addEventListener('click', () => heard.push('click'));
    // `force`: the row is aria-disabled, which the test runner would wait on.
    await userEvent.click(actionOf('git: diff'), { force: true });
    await settle(el);
    expect(removed).toEqual([]);
    expect(heard).toEqual([]);
  });

  it('keeps the app’s own description of the row next to the action', async () => {
    await mount(`
      <span id="diff-hint">Last run today</span>
      <l-command label="Search the app">
        <l-command-item value="diff" aria-describedby="diff-hint">git: diff<span slot="action" data-shortcut="Shift+Backspace">Remove from history</span></l-command-item>
      </l-command>`);
    const row = option('git: diff').element() as CommandItem;
    const hint = document.getElementById('diff-hint')!;
    expect(row.ariaDescribedByElements).toEqual([hint, actionOf('git: diff')]);
    actionOf('git: diff').remove();
    await new Promise((r) => setTimeout(r, 0));
    expect(row.ariaDescribedByElements).toEqual([hint]);
  });

  it('keeps the active row in place on later changes to the list', async () => {
    const el = await mount(ACTIONS);
    removeOnAction(el);
    await userEvent.click(input());
    await userEvent.click(actionOf('workspace: reload'));
    await userEvent.keyboard('{ArrowUp}');
    await settle(el);
    const late = document.createElement('l-command-item');
    late.textContent = 'git: push';
    el.append(late);
    await settle(el);
    expect(activeOption()?.label).toBe('git: diff');
  });

  it('leaves a key that edits text to the input while a query is typed', async () => {
    const el = await mount(ACTIONS);
    const removed = removeOnAction(el);
    await userEvent.click(input());
    await userEvent.keyboard('git{Shift>}{Backspace}{/Shift}');
    await settle(el);
    expect(removed).toEqual([]);
    expect(el.query).toBe('gi');
  });

  it('removes no row when the key that clears the query stays held', async () => {
    const el = await mount(ACTIONS);
    const removed = removeOnAction(el);
    await userEvent.click(input());
    await userEvent.keyboard('g{Shift>}{Backspace>4/}{/Shift}');
    await settle(el);
    expect(el.query).toBe('');
    expect(removed).toEqual([]);
  });

  it('runs the action once while its key is held', async () => {
    const el = await mount(ACTIONS);
    const removed = removeOnAction(el);
    await userEvent.click(input());
    await userEvent.keyboard('{Shift>}{Backspace>4/}{/Shift}');
    await settle(el);
    expect(removed).toEqual(['diff']);
  });

  it('keeps the action out of the tab order and out of the row’s name', async () => {
    const el = await mount(ACTIONS);
    await userEvent.click(input());
    await userEvent.tab();
    expect(deepActiveElement()).not.toBe(actionOf('git: diff'));
    expect(el.contains(deepActiveElement())).toBe(false);
    expect(option('git: diff').query()).not.toBeNull();
  });

  it('describes the row with the action’s text', async () => {
    await mount(ACTIONS);
    const row = option('git: diff').element() as CommandItem;
    expect(row.ariaDescribedByElements).toEqual([actionOf('git: diff')]);
    expect((option('git: pull').element() as CommandItem).ariaDescribedByElements ?? []).toEqual(
      [],
    );
  });
});

describe('Accessibility', () => {
  describe('Roles and accessible names', () => {
    it('exposes the input as a combobox named by `label`, controlling a listbox (WCAG 4.1.2 / RGAA 7.1)', async () => {
      const el = await mount(FIXTURE);
      const combobox = input().element() as HTMLInputElement;
      expect(combobox.getAttribute('aria-expanded')).toBe('true');
      expect(combobox.getAttribute('aria-autocomplete')).toBe('list');
      expect(combobox.ariaControlsElements).toEqual([
        el.shadowRoot!.querySelector('[role="listbox"]'),
      ]);
      expect(page.getByRole('listbox', { name: 'Search the app' }).query()).not.toBeNull();
    });

    it('exposes each row as an option and each group as a group named by `label` (WCAG 1.3.1 / RGAA 9.3)', async () => {
      await mount(FIXTURE);
      expect(page.getByRole('option').elements()).toHaveLength(6);
      expect(page.getByRole('group', { name: 'Pages' }).query()).not.toBeNull();
      expect(page.getByRole('group', { name: 'Theme' }).query()).not.toBeNull();
    });

    it('marks a disabled row `aria-disabled` (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(FIXTURE);
      expect(page.getByRole('option', { name: 'Invoices', disabled: true }).query()).not.toBeNull();
    });

    it('points `aria-activedescendant` at the active row, the one marked selected (WCAG 4.1.2 / RGAA 7.1)', async () => {
      const el = await mount(FIXTURE);
      await typeQuery(el, 'mode');
      expect(activeOption()).toBe(option('Dark mode').element());
      expect(page.getByRole('option', { selected: true }).elements()).toEqual([
        option('Dark mode').element(),
      ]);
    });

    it('announces the number of results once the user types (WCAG 4.1.3 / RGAA 7.5)', async () => {
      const el = await mount(FIXTURE);
      const live = el.shadowRoot!.querySelector('[aria-live="polite"]')!;
      expect(live.textContent.trim()).toBe('');
      await typeQuery(el, 'mode');
      expect(live.textContent.trim()).toBe('2 results');
      await userEvent.keyboard('zzz');
      await settle(el);
      expect(live.textContent.trim()).toBe('No results');
    });

    it('announces the app’s own text when nothing matches (WCAG 4.1.3 / RGAA 7.5)', async () => {
      const el = await mount(
        FIXTURE.replace('</l-command>', '<p slot="empty">No command found</p></l-command>'),
      );
      const live = el.shadowRoot!.querySelector('[aria-live="polite"]')!;
      await typeQuery(el, 'zzz');
      expect(live.textContent.trim()).toBe('No command found');
      el.querySelector('[slot="empty"]')!.firstChild!.nodeValue = 'Search unavailable';
      await settle(el);
      expect(live.textContent.trim()).toBe('Search unavailable');
    });
  });

  describe('Keyboard interaction (APG combobox, list autocomplete with automatic selection)', () => {
    it('moves the active row with ArrowDown and ArrowUp, skipping disabled rows (WCAG 2.1.1 / RGAA 7.3)', async () => {
      const el = await mount(FIXTURE);
      await userEvent.click(input());
      expect(activeOption()?.label).toBe('Organizations');
      await userEvent.keyboard('{ArrowDown}');
      await settle(el);
      expect(activeOption()?.label).toBe('Contacts');
      await userEvent.keyboard('{ArrowDown}');
      await settle(el);
      expect(activeOption()?.label).toBe('Quotes');
      await userEvent.keyboard('{ArrowUp}');
      await settle(el);
      expect(activeOption()?.label).toBe('Contacts');
    });

    it('wraps from the last row to the first and back (WCAG 2.1.1 / RGAA 7.3)', async () => {
      const el = await mount(FIXTURE);
      await userEvent.click(input());
      await userEvent.keyboard('{ArrowUp}');
      await settle(el);
      expect(activeOption()?.label).toBe('Light mode');
      await userEvent.keyboard('{ArrowDown}');
      await settle(el);
      expect(activeOption()?.label).toBe('Organizations');
    });

    it('activates the first match again after each keystroke', async () => {
      const el = await mount(FIXTURE);
      await userEvent.click(input());
      await userEvent.keyboard('{ArrowDown}{ArrowDown}');
      await userEvent.keyboard('mode');
      await settle(el);
      expect(activeOption()?.label).toBe('Dark mode');
    });

    it('leaves Home and End to the text field: the active row stays', async () => {
      const el = await mount(FIXTURE);
      await userEvent.click(input());
      await userEvent.keyboard('{ArrowDown}');
      await userEvent.keyboard('{Home}');
      await settle(el);
      expect(activeOption()?.label).toBe('Contacts');
      await userEvent.keyboard('{End}');
      await settle(el);
      expect(activeOption()?.label).toBe('Contacts');
    });
  });

  describe('Focus management', () => {
    it('keeps DOM focus in the input while the arrows move the active row (WCAG 2.4.3 / RGAA 12.8)', async () => {
      const el = await mount(FIXTURE);
      await userEvent.click(input());
      await userEvent.keyboard('{ArrowDown}');
      await settle(el);
      expect(deepActiveElement()).toBe(el.shadowRoot!.querySelector('input'));
    });

    it('is one Tab stop: Tab leaves the list (WCAG 2.1.2 / RGAA 12.9)', async () => {
      // An input, not a button: macOS WebKit skips buttons on Tab.
      await mount(`${FIXTURE}<input aria-label="After" />`);
      await userEvent.click(input());
      await userEvent.tab();
      const after = host.querySelector('input[aria-label="After"]');
      await waitUntil(() => document.activeElement === after);
      expect(document.activeElement).toBe(after);
    });
  });
});
