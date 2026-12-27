import { afterEach, describe, expect, it } from 'vite-plus/test';
import { page } from 'vite-plus/test/browser/context';
// The end actions (clear, chevron) are sized from the form-control tokens — a
// required stylesheet — so without it they collapse and cannot be clicked.
import '../../src/css/tokens.css';
import '../../src/elements/form-field/index.js';
import '../../src/elements/dialog/index.js';
import '../../src/elements/tree-select/index.js';
import type { TreeSelect } from '../../src/elements/tree-select/tree-select.js';
import type { Tree } from '../../src/elements/tree/tree.js';
import type { TreeItem } from '../../src/elements/tree-item/tree-item.js';
import { deepActiveElement } from './support/a11y.js';
import { waitForEvent } from './support/events.js';
import { waitUntil } from './support/timing.js';
import { userEvent } from './support/user-event.js';

// Drives l-tree-select like a person: open the field, look through the tree or
// search it, pick an item; and asserts what a user, their screen reader or the
// form observes.

let host: HTMLElement;

afterEach(() => host?.remove());

async function mount(html: string): Promise<TreeSelect> {
  host = document.createElement('div');
  host.innerHTML = html;
  document.body.append(host);
  await customElements.whenDefined('l-tree-select');
  const el = host.querySelector<TreeSelect>('l-tree-select')!;
  await settle(el);
  return el;
}

// The tree syncs on a microtask and a MutationObserver, then its items render,
// then the field reads them.
async function settle(el: TreeSelect) {
  for (let i = 0; i < 2; i++) {
    await el.updateComplete;
    await new Promise((r) => setTimeout(r, 0));
    await Promise.all(
      [...el.querySelectorAll<TreeItem>('l-tree-item')].map((item) => item.updateComplete),
    );
  }
}

const ITEMS = `
  <l-tree-item value="lyon">Lyon
    <l-tree-item value="lyon-a">Building A
      <l-tree-item value="lyon-a-1">Floor 1</l-tree-item>
      <l-tree-item value="lyon-a-2">Floor 2</l-tree-item>
    </l-tree-item>
  </l-tree-item>
  <l-tree-item value="nantes">Nantes
    <l-tree-item value="nantes-1">Floor 1</l-tree-item>
  </l-tree-item>
  <l-tree-item value="remote">Remote</l-tree-item>
`;
const field = (attributes = '', tree = '') => `
  <l-tree-select label="Location" name="location" placeholder="Choose a location" ${attributes}>
    <l-tree ${tree}>${ITEMS}</l-tree>
  </l-tree-select>`;

const trigger = () => page.getByRole('combobox', { name: 'Location' });
const triggerText = () => trigger().element().textContent!.replace(/\s+/g, ' ').trim();
const treeitem = (name: string) => page.getByRole('treeitem', { name, exact: true });
const searchBox = () => page.getByRole('searchbox', { name: 'Search' });
const focusedItem = () => (deepActiveElement() as TreeItem | null)?.value;
const expanded = () => trigger().element().getAttribute('aria-expanded') === 'true';
const formValue = () => new FormData(host.querySelector('form')!).get('location');

async function open(el: TreeSelect) {
  const shown = waitForEvent(el, 'after-show');
  await userEvent.click(trigger());
  await shown;
  await settle(el);
}

describe('A user picks an item in the tree', () => {
  it('shows the placeholder until something is picked', async () => {
    await mount(field());
    expect(triggerText()).toBe('Choose a location');
  });

  it('shows the picked item, then the branches around it, and closes', async () => {
    const el = await mount(field('value="lyon-a"'));
    await open(el);
    // The branch holding the value is open: open the value itself for its floors.
    const branch = el.querySelector<TreeItem>('[value="lyon-a"]')!;
    await userEvent.click(branch.shadowRoot!.querySelector('[part="expand-button"]'));
    await settle(el);
    await userEvent.click(treeitem('Floor 2'));
    await settle(el);
    expect(el.value).toBe('lyon-a-2');
    expect(triggerText()).toBe('Floor 2 Building A, Lyon');
    expect(expanded()).toBe(false);
  });

  it('picks a branch with a click on its row, without opening it', async () => {
    const el = await mount(field());
    await open(el);
    await userEvent.click(treeitem('Nantes'));
    expect(el.value).toBe('nantes');
    expect(el.querySelector<TreeItem>('[value="nantes"]')!.expanded).toBe(false);
  });

  it('only opens a branch when the tree takes leaves only', async () => {
    const el = await mount(field('', 'selection="leaf"'));
    await open(el);
    await userEvent.click(treeitem('Nantes'));
    await settle(el);
    expect(el.value).toBe('');
    expect(expanded()).toBe(true);
    await userEvent.click(treeitem('Floor 1'));
    expect(el.value).toBe('nantes-1');
  });

  it('tells the page once, with the value', async () => {
    const el = await mount(field());
    const values: string[] = [];
    el.addEventListener('change', (e) => values.push(e.value));
    await open(el);
    await userEvent.click(treeitem('Remote'));
    await settle(el);
    await open(el);
    await userEvent.click(treeitem('Remote'));
    await settle(el);
    expect(values).toEqual(['remote']);
    expect(expanded()).toBe(false);
  });

  it('empties the field with the clear button', async () => {
    const el = await mount(field('with-clear value="remote"'));
    await userEvent.click(page.getByRole('button', { name: 'Clear' }));
    await settle(el);
    expect(el.value).toBe('');
    expect(triggerText()).toBe('Choose a location');
    expect(deepActiveElement()).toBe(trigger().element());
  });

  it('closes on a press elsewhere in the page', async () => {
    const el = await mount(`${field()}<p style="margin-top: 400px">Outside</p>`);
    await open(el);
    await userEvent.click(page.getByText('Outside'));
    await settle(el);
    expect(expanded()).toBe(false);
  });
});

describe('A user reads where the picked item is', () => {
  const PLACES = `
    <l-tree-item value="lyon">Lyon
      <l-tree-item value="main">Building A
        <l-tree-item value="floor">Floor 2
          <l-tree-item value="room">Room 12</l-tree-item>
        </l-tree-item>
      </l-tree-item>
    </l-tree-item>`;
  const place = (width: number, attributes = 'path-position="start"') => `
    <div style="width: ${width}px">
      <l-tree-select label="Location" value="room" ${attributes}>
        <l-tree>${PLACES}</l-tree>
      </l-tree-select>
    </div>`;

  const inField = (selector: string) => [
    ...trigger().element().querySelectorAll<HTMLElement>(selector),
  ];
  const label = () => inField('.label')[0];
  /** The branches drawn in the field, from left to right, the ellipsis included. */
  const drawnBranches = () =>
    inField('.branch')
      .filter((branch) => branch.getBoundingClientRect().width > 1)
      .sort((a, b) => a.getBoundingClientRect().left - b.getBoundingClientRect().left)
      .map((branch) => branch.textContent.replace(', ', ''));
  const labelIsCut = () => label().scrollWidth > label().clientWidth;
  /** What a screen reader gets: the text, without what is hidden from it. */
  const spoken = () => {
    const copy = trigger().element().cloneNode(true) as HTMLElement;
    for (const node of copy.querySelectorAll('[aria-hidden="true"]')) node.remove();
    return copy.textContent.replace(/\s+/g, ' ').trim();
  };
  const tooltip = () => inField('.value')[0].getAttribute('title');

  it('reads the branches from the root down, then the item, with `path-position="start"`', async () => {
    await mount(place(400));
    expect(drawnBranches()).toEqual(['Lyon', 'Building A', 'Floor 2']);
    expect(label().textContent).toBe('Room 12');
    expect(label().getBoundingClientRect().left).toBeGreaterThan(
      inField('.branch:last-child')[0].getBoundingClientRect().right,
    );
    expect(tooltip()).toBeNull();
  });

  it('loses whole branches in a narrow field, the farthest first, and the label last', async () => {
    await mount(place(400));
    const box = host.firstElementChild as HTMLElement;
    const seen = new Set<string>();
    for (let width = 400; width >= 60; width -= 2.3) {
      box.style.width = `${width}px`;
      await new Promise((r) => requestAnimationFrame(() => setTimeout(r)));
      const drawn = drawnBranches();
      seen.add(drawn.join(' '));
      // The label is whole for as long as a branch is there to give its room.
      if (drawn.join() !== '…') expect(labelIsCut(), `${width}px`).toBe(false);
    }
    expect([...seen]).toEqual([
      'Lyon Building A Floor 2',
      '… Building A Floor 2',
      '… Floor 2',
      '…',
    ]);
    expect(labelIsCut()).toBe(true);
  });

  it('loses branches rather than widen a column of the page', async () => {
    await mount(
      `<div style="display: grid; width: 200px">${place(0).replace('width: 0px', '')}</div>`,
    );
    expect(host.querySelector('l-tree-select')!.getBoundingClientRect().width).toBe(200);
    expect(drawnBranches()[0]).toBe('…');
  });

  it('shows the branches again once there is room', async () => {
    await mount(place(130));
    expect(drawnBranches()).toEqual(['…']);
    await new Promise((r) => setTimeout(r, 100));
    (host.firstElementChild as HTMLElement).style.width = '400px';
    await waitUntil(() => drawnBranches().length === 3);
    expect(drawnBranches()).toEqual(['Lyon', 'Building A', 'Floor 2']);
    expect(tooltip()).toBeNull();
  });

  it('shows the branches again in a field as wide as its content', async () => {
    const el = await mount(place(400));
    el.style.inlineSize = 'fit-content';
    const box = host.firstElementChild as HTMLElement;
    const errors: string[] = [];
    const onError = (e: ErrorEvent) => errors.push(e.message);
    window.addEventListener('error', onError);
    await new Promise((r) => setTimeout(r, 100));
    const whole = el.getBoundingClientRect().width;
    box.style.width = '200px';
    await waitUntil(() => drawnBranches()[0] === '…');
    expect(drawnBranches()[0]).toBe('…');
    await new Promise((r) => setTimeout(r, 100));
    box.style.width = '400px';
    await waitUntil(() => drawnBranches().length === 3 && drawnBranches()[0] !== '…');
    expect(drawnBranches()).toEqual(['Lyon', 'Building A', 'Floor 2']);
    expect(el.getBoundingClientRect().width).toBeCloseTo(whole, 0);
    await new Promise((r) => setTimeout(r, 100));
    window.removeEventListener('error', onError);
    expect(errors).toEqual([]);
  });

  it('loses branches before the item is cut, whatever the padding of `::part(label)`', async () => {
    await mount(`<style>l-tree-select::part(label) { padding-inline: 12px; }</style>${place(400)}`);
    const box = host.querySelector<HTMLElement>('[style]')!;
    for (let width = 400; width >= 180; width -= 5) {
      box.style.width = `${width}px`;
      await new Promise((r) => requestAnimationFrame(() => setTimeout(r)));
      if (drawnBranches().join() !== '…') expect(labelIsCut(), `${width}px`).toBe(false);
    }
    expect(drawnBranches()[0]).toBe('…');
  });

  it('fits again when a style of the page widens the text, and not the field', async () => {
    const el = await mount(place(400));
    await new Promise((r) => setTimeout(r, 100));
    expect(drawnBranches()[0]).toBe('Lyon');
    el.style.setProperty('--separator', "'—————————'");
    await waitUntil(() => drawnBranches()[0] === '…');
    expect(drawnBranches()[0]).toBe('…');
    expect(labelIsCut()).toBe(false);
    expect(tooltip()).toBe('Lyon, Building A, Floor 2, Room 12');
    el.style.removeProperty('--separator');
    await waitUntil(() => tooltip() === null);
    expect(drawnBranches()).toEqual(['Lyon', 'Building A', 'Floor 2']);
  });

  it('gives the whole path in a tooltip when part of it is cut, in both orders', async () => {
    const el = await mount(place(130));
    expect(tooltip()).toBe('Lyon, Building A, Floor 2, Room 12');
    el.pathPosition = 'end';
    await settle(el);
    expect(tooltip()).toBe('Room 12, Floor 2, Building A, Lyon');
  });

  it('writes no tooltip over a value shown whole, nor over the placeholder', async () => {
    const el = await mount(place(414, 'with-clear'));
    expect(tooltip()).toBeNull();
    (host.firstElementChild as HTMLElement).style.width = '130px';
    await waitUntil(() => tooltip() !== null);
    expect(tooltip()).not.toBeNull();
    await userEvent.click(page.getByRole('button', { name: 'Clear' }));
    await settle(el);
    expect(tooltip()).toBeNull();
  });

  it('is told the whole path, in the order of the screen, even when part of it is cut (WCAG 1.3.2 / RGAA 10.3)', async () => {
    await mount(place(130));
    expect(spoken()).toBe('Lyon, Building A, Floor 2, Room 12');
  });

  it('starts from the right in a right-to-left page, and still cuts the root first', async () => {
    await mount(`<div dir="rtl">${place(400)}</div>`);
    expect(drawnBranches()).toEqual(['Floor 2', 'Building A', 'Lyon']);
    expect(label().getBoundingClientRect().right).toBeLessThan(
      inField('.branch:last-child')[0].getBoundingClientRect().left,
    );
    await new Promise((r) => setTimeout(r, 100));
    host.querySelector<HTMLElement>('[style]')!.style.width = '220px';
    await waitUntil(() => drawnBranches().length === 2);
    expect(drawnBranches()).toEqual(['Floor 2', '…']);
  });

  it('sees a chevron between the branches, or only the `--separator` of the page', async () => {
    const el = await mount(place(400));
    const separator = () => getComputedStyle(inField('.branch:last-child')[0], '::after');
    expect(separator().content).toMatch(/^""/);
    expect(separator().maskImage).toContain('svg');
    expect(parseFloat(separator().width)).toBeCloseTo(6, 0);

    for (const [value, drawn] of [
      ["'/'", '"/"'],
      ['url("data:image/gif;base64,R0lGODlhAQABAAAAACw=")', 'url("data:image/gif'],
    ]) {
      el.style.setProperty('--separator', value);
      expect(separator().content).toContain(drawn);
      expect(separator().maskImage).toBe('none');
      expect(separator().backgroundColor).toBe('rgba(0, 0, 0, 0)');
    }
  });

  it('sees the separator in the color the page gives it, chevron or text', async () => {
    const el = await mount(place(400));
    const separator = () => getComputedStyle(inField('.branch:last-child')[0], '::after');
    el.style.setProperty('--separator-color', 'rgb(200, 0, 0)');
    expect(separator().backgroundColor).toBe('rgb(200, 0, 0)');
    el.style.setProperty('--separator', "'/'");
    expect(separator().color).toBe('rgb(200, 0, 0)');
    expect(getComputedStyle(inField('.branch:last-child')[0]).color).not.toBe('rgb(200, 0, 0)');
  });

  it('sees the item alone restyled by `::part(label)`, in both orders', async () => {
    const el = await mount(
      `<style>l-tree-select::part(label) { font-weight: 300; }</style>${place(400)}`,
    );
    for (const position of ['start', 'end'] as const) {
      el.pathPosition = position;
      await settle(el);
      expect(label().textContent).toBe('Room 12');
      expect(getComputedStyle(label()).fontWeight).toBe('300');
      expect(getComputedStyle(inField('.path')[0]).fontWeight).toBe('400');
    }
  });

  it('shows an item with no branch around it alone', async () => {
    const el = await mount(place(400));
    el.value = 'lyon';
    await settle(el);
    expect(drawnBranches()).toEqual([]);
    expect(spoken()).toBe('Lyon');
  });
});

describe('A user points at a row of the panel', () => {
  const rowHeight = (value: string) =>
    host
      .querySelector(`l-tree-item[value="${value}"]`)!
      .shadowRoot!.querySelector('[part="row"]')!
      .getBoundingClientRect().height;

  it('gets rows as tall as those of a select, and denser ones in a tree on its own', async () => {
    const el = await mount(`${field()}<l-tree aria-label="Files">
      <l-tree-item value="alone">Documents</l-tree-item>
    </l-tree>`);
    await open(el);

    expect(rowHeight('lyon')).toBe(36);
    expect(rowHeight('remote')).toBe(36);
    expect(rowHeight('alone')).toBe(28);
  });

  it('gets the height the page sets on the tree', async () => {
    const el = await mount(`<style>
        l-tree { --row-height: 1.75rem }
      </style>${field()}`);
    await open(el);

    expect(rowHeight('lyon')).toBe(28);
  });
});

describe('A user searches the tree', () => {
  it('keeps the matches with the branches around them, and announces how many', async () => {
    const el = await mount(field('searchable'));
    await open(el);
    await userEvent.type(searchBox(), 'floor 1');
    await settle(el);
    expect(treeitem('Lyon').elements()).toHaveLength(1);
    expect(treeitem('Remote').elements()).toHaveLength(0);
    expect(el.shadowRoot!.querySelector('[aria-live]')!.textContent.trim()).toBe('2 results');
  });

  it('says when nothing matches', async () => {
    const el = await mount(field('searchable'));
    await open(el);
    await userEvent.type(searchBox(), 'zzz');
    await settle(el);
    expect(el.shadowRoot!.querySelector('[part="empty"]')!.textContent.trim()).toBe('No results');
    expect(el.shadowRoot!.querySelector('[aria-live]')!.textContent.trim()).toBe('No results');
  });

  it('picks a result from the keyboard alone', async () => {
    const el = await mount(field('searchable'));
    await open(el);
    await userEvent.type(searchBox(), 'floor 2');
    await settle(el);
    await userEvent.keyboard('{ArrowDown}');
    expect(focusedItem()).toBe('lyon-a-2');
    await userEvent.keyboard('{Enter}');
    expect(el.value).toBe('lyon-a-2');
  });

  it('shows the whole tree again the next time it opens', async () => {
    const el = await mount(field('searchable'));
    await open(el);
    await userEvent.type(searchBox(), 'floor 2');
    await settle(el);
    await userEvent.keyboard('{Escape}');
    await settle(el);
    await open(el);
    expect((searchBox().element() as HTMLInputElement).value).toBe('');
    expect(treeitem('Remote').elements()).toHaveLength(1);
  });

  it('does not let the query pass for a change of the value', async () => {
    const el = await mount(field('searchable'));
    const events: string[] = [];
    for (const type of ['input', 'change']) host.addEventListener(type, (e) => events.push(e.type));
    await open(el);
    await userEvent.type(searchBox(), 'lyon');
    await userEvent.keyboard('{Escape}');
    await settle(el);
    expect(events).toEqual([]);
  });

  it('shows and counts the results that load during the search', async () => {
    const el = await mount(field('searchable'));
    await open(el);
    await userEvent.type(searchBox(), 'oslo');
    await settle(el);
    expect(el.shadowRoot!.querySelector('[aria-live]')!.textContent.trim()).toBe('No results');
    const item = document.createElement('l-tree-item');
    item.setAttribute('value', 'oslo');
    item.textContent = 'Oslo';
    el.querySelector('l-tree')!.append(item);
    await settle(el);
    expect(item.checkVisibility()).toBe(true);
    expect(el.shadowRoot!.querySelector('[aria-live]')!.textContent.trim()).toBe('1 result');
  });
});

describe('A user searches a tree taller than its panel', () => {
  // 12 buildings of 8 floors, the picked one near the end.
  const tall = `
    <l-tree-select label="Location" searchable value="b11-f7">
      <l-tree>${Array.from(
        { length: 12 },
        (_, b) => `
        <l-tree-item value="b${b}" expanded>Building ${b}${Array.from(
          { length: 8 },
          (_, f) => `<l-tree-item value="b${b}-f${f}">Floor ${b}.${f}</l-tree-item>`,
        ).join('')}</l-tree-item>`,
      ).join('')}</l-tree>
    </l-tree-select>`;

  const inView = (el: TreeSelect, value: string) => {
    const list = el.shadowRoot!.querySelector('[part="tree"]')!.getBoundingClientRect();
    const row = el
      .querySelector(`[value="${value}"]`)!
      .shadowRoot!.querySelector('[part="row"]')!
      .getBoundingClientRect();
    return row.height > 0 && row.top >= list.top - 1 && row.bottom <= list.bottom + 1;
  };

  it('sees the first results, not those around the picked item', async () => {
    const el = await mount(tall);
    await open(el);
    expect(inView(el, 'b11-f7')).toBe(true);
    await userEvent.type(searchBox(), 'floor');
    await settle(el);
    expect(inView(el, 'b0-f0')).toBe(true);
  });

  it('sees the first results after a search that found nothing', async () => {
    const el = await mount(tall);
    await open(el);
    await userEvent.type(searchBox(), 'x');
    await settle(el);
    await userEvent.fill(searchBox(), 'floor');
    await settle(el);
    expect(inView(el, 'b0-f0')).toBe(true);
  });

  it('comes back to the picked item when the search box is emptied', async () => {
    const el = await mount(tall);
    await open(el);
    await userEvent.type(searchBox(), 'building');
    await settle(el);
    expect(inView(el, 'b11-f7')).toBe(false);
    await userEvent.clear(searchBox());
    await settle(el);
    expect(inView(el, 'b11-f7')).toBe(true);
  });
});

describe('A tree that comes during a search', () => {
  const live = (el: TreeSelect) => el.shadowRoot!.querySelector('[aria-live]')!.textContent.trim();
  const shown = (el: TreeSelect) =>
    [...el.querySelectorAll<TreeItem>('l-tree-item')]
      .filter((item) => item.checkVisibility())
      .map((item) => item.value);

  it('is searched when it arrives after the first letters', async () => {
    const el = await mount('<l-tree-select label="Location" searchable></l-tree-select>');
    await open(el);
    await userEvent.type(searchBox(), 'remote');
    await settle(el);
    expect(live(el)).toBe('No results');
    el.innerHTML = `<l-tree>${ITEMS}</l-tree>`;
    await settle(el);
    expect(shown(el)).toEqual(['remote']);
    expect(live(el)).toBe('1 result');
  });

  it('is searched when it takes the place of another, which is left whole', async () => {
    const el = await mount(field('searchable'));
    await open(el);
    await userEvent.type(searchBox(), 'nantes');
    await settle(el);
    const former = el.querySelector<Tree>('l-tree')!;
    el.innerHTML = `<l-tree>${ITEMS.replace('Nantes', 'Oslo')}</l-tree>`;
    await settle(el);
    expect(shown(el)).toEqual([]);
    expect(live(el)).toBe('No results');
    expect(former.query).toBe('');
  });
});

describe('A tree holds items that are not values', () => {
  const GROUPS = `
    <l-tree-select label="Location" placeholder="Choose a location">
      <l-tree>
        <l-tree-item id="group">Lyon<l-tree-item value="lyon-a">Building A</l-tree-item></l-tree-item>
      </l-tree>
    </l-tree-select>`;

  it('keeps the placeholder while the field is empty', async () => {
    await mount(GROUPS);
    expect(triggerText()).toBe('Choose a location');
  });

  it('opens an item with no `value` instead of picking it', async () => {
    const el = await mount(GROUPS);
    let changes = 0;
    el.addEventListener('change', () => changes++);
    await open(el);
    await userEvent.click(treeitem('Lyon'));
    await settle(el);
    expect(expanded()).toBe(true);
    expect(treeitem('Lyon').element().getAttribute('aria-expanded')).toBe('true');
    expect(treeitem('Lyon').element().getAttribute('aria-selected')).toBe('false');
    expect(changes).toBe(0);
    await userEvent.click(treeitem('Building A'));
    expect(el.value).toBe('lyon-a');
  });

  it('opens an item whose `value` a framework left out, instead of picking it', async () => {
    const el = await mount(GROUPS);
    const group = el.querySelector<TreeItem>('#group')!;
    // What Vue does for `:value="undefined"`.
    group.value = '';
    group.removeAttribute('value');
    await settle(el);
    expect(triggerText()).toBe('Choose a location');
    el.value = 'lyon-a';
    await settle(el);
    await open(el);
    // Its row, not its middle, where the picked item shows.
    await userEvent.click(group.shadowRoot!.querySelector('[part="row"]'));
    await settle(el);
    expect(el.value).toBe('lyon-a');
    expect(expanded()).toBe(true);
  });

  it('picks the item whose empty `value` a framework writes as a property', async () => {
    const el = await mount(GROUPS);
    el.querySelector<TreeItem>('#group')!.value = '';
    await settle(el);
    expect(triggerText()).toBe('Lyon');
  });

  it('picks the item with an empty `value`, as an "All" choice', async () => {
    const el = await mount(field('value="lyon"').replace('value="remote"', 'value=""'));
    await open(el);
    await userEvent.click(treeitem('Remote'));
    await settle(el);
    expect(el.value).toBe('');
    expect(triggerText()).toBe('Remote');
  });
});

describe('A form holds the picked value', () => {
  it('submits it under its name, already up to date in the `change` event', async () => {
    const el = await mount(`<form>${field()}</form>`);
    let seen: unknown;
    el.addEventListener('change', () => (seen = formValue()));
    await open(el);
    await userEvent.click(treeitem('Remote'));
    expect(seen).toBe('remote');
  });

  it('starts from the `selected` item and comes back to it on reset', async () => {
    const el = await mount(
      `<form>${field().replace('value="remote"', 'value="remote" selected')}</form>`,
    );
    expect(formValue()).toBe('remote');
    el.value = 'lyon';
    host.querySelector('form')!.reset();
    await settle(el);
    expect(formValue()).toBe('remote');
    expect(triggerText()).toBe('Remote');
  });

  it('blocks the form while required and empty, and shows it (WCAG 3.3.1 / RGAA 11.10)', async () => {
    const el = await mount(`<form>${field('required')}<button>Send</button></form>`);
    expect(trigger().element().getAttribute('aria-required')).toBe('true');
    expect(trigger().element().hasAttribute('aria-invalid')).toBe(false);
    await userEvent.click(page.getByRole('button', { name: 'Send' }));
    await waitUntil(() => trigger().element().hasAttribute('aria-invalid'));
    expect(trigger().element().getAttribute('aria-invalid')).toBe('true');
    el.value = 'lyon';
    await settle(el);
    expect(el.checkValidity()).toBe(true);
    expect(trigger().element().hasAttribute('aria-invalid')).toBe(false);
  });
});

describe('The page drives the field', () => {
  it('marks a value it sets in the tree, without a `change` event', async () => {
    const el = await mount(field());
    let changes = 0;
    el.addEventListener('change', () => changes++);
    el.value = 'nantes-1';
    await settle(el);
    expect(el.querySelector<TreeItem>('[value="nantes-1"]')!.selected).toBe(true);
    expect(triggerText()).toBe('Floor 1 Nantes');
    expect(changes).toBe(0);
  });

  it('shows the label of a value whose item arrives later', async () => {
    const el = await mount(field('value="oslo"'));
    expect(triggerText()).toBe('Choose a location');
    const item = document.createElement('l-tree-item');
    item.setAttribute('value', 'oslo');
    item.textContent = 'Oslo';
    el.querySelector('l-tree')!.append(item);
    await settle(el);
    expect(triggerText()).toBe('Oslo');
    expect(el.value).toBe('oslo');
  });

  it('takes the item the page selects later as its initial value', async () => {
    const el = await mount(`<form>${field()}</form>`);
    const select = async (value: string) => {
      el.querySelector<TreeItem>(`[value="${value}"]`)!.selected = true;
      await settle(el);
    };
    await select('remote');
    expect(triggerText()).toBe('Remote');
    expect(formValue()).toBe('remote');
    await select('nantes');
    expect(triggerText()).toBe('Nantes');
    expect(el.querySelector<TreeItem>('[value="remote"]')!.selected).toBe(false);
  });

  it('keeps its value when the page then selects another item', async () => {
    const el = await mount(field('value="lyon"'));
    el.querySelector<TreeItem>('[value="remote"]')!.selected = true;
    await settle(el);
    expect(el.value).toBe('lyon');
    const tree = el.querySelector<Tree>('l-tree')!;
    expect(tree.getSelection().map((item) => item.value)).toEqual(['lyon']);
  });

  it('does not fight with a tree that refuses its value', async () => {
    const el = await mount(field('value="lyon"', 'selection="leaf"'));
    let writes = 0;
    new MutationObserver((records) => (writes += records.length)).observe(el, {
      subtree: true,
      attributeFilter: ['selected'],
    });
    el.querySelector<TreeItem>('[value="lyon"]')!.selected = true;
    for (let i = 0; i < 5; i++) await settle(el);
    expect(writes).toBeLessThan(5);
    expect(triggerText()).toBe('Lyon');
  });

  it('takes the number a framework binds as a value', async () => {
    const el = await mount(field());
    const item = el.querySelector<TreeItem>('[value="remote"]')!;
    (item as { value: unknown }).value = 7;
    await settle(el);
    await open(el);
    await userEvent.click(treeitem('Remote'));
    await settle(el);
    expect(el.value).toBe('7');
    expect(triggerText()).toBe('Remote');
    el.value = 'lyon';
    (el as { value: unknown }).value = 7;
    await settle(el);
    expect(triggerText()).toBe('Remote');
  });

  it('leaves the comments of a framework out of the label', async () => {
    await mount(field('value="remote"').replace('>Remote<', '>Remote<!--v-if--><'));
    expect(triggerText()).toBe('Remote');
  });

  it('keeps the panel closed when it cancels `show`', async () => {
    const el = await mount(field());
    el.addEventListener('show', (e) => e.preventDefault());
    await userEvent.click(trigger());
    await settle(el);
    expect(expanded()).toBe(false);
  });

  it('cannot be opened while disabled', async () => {
    const el = await mount(field('disabled'));
    el.show();
    await settle(el);
    expect(expanded()).toBe(false);
    expect((trigger().element() as HTMLButtonElement).disabled).toBe(true);
  });
});

describe('Accessibility', () => {
  describe('Roles and accessible names', () => {
    it('exposes a combobox that opens a dialog holding the tree (WCAG 4.1.2 / RGAA 7.1)', async () => {
      const el = await mount(field());
      expect(trigger().element().getAttribute('aria-haspopup')).toBe('dialog');
      expect(expanded()).toBe(false);
      await open(el);
      expect(expanded()).toBe(true);
      expect(page.getByRole('dialog', { name: 'Location' }).elements()).toHaveLength(1);
      expect(page.getByRole('tree', { name: 'Location' }).elements()).toHaveLength(1);
    });

    it('takes its name from the label of its l-form-field (WCAG 4.1.2 / RGAA 11.1)', async () => {
      await mount(
        `<l-form-field><label>Place</label><l-tree-select><l-tree>${ITEMS}</l-tree></l-tree-select></l-form-field>`,
      );
      expect(page.getByRole('combobox', { name: 'Place' }).elements()).toHaveLength(1);
    });

    it('is described by the hint of its l-form-field (WCAG 1.3.1 / RGAA 11.10)', async () => {
      const el = await mount(
        `<l-form-field><label>Place</label><l-tree-select><l-tree>${ITEMS}</l-tree></l-tree-select><p class="l-hint">Left at the desk</p></l-form-field>`,
      );
      el.requestUpdate();
      await settle(el);
      const [hint] = page
        .getByRole('combobox', { name: 'Place' })
        .element().ariaDescribedByElements!;
      expect(hint.textContent).toBe('Left at the desk');
    });

    it('keeps the name the page gave the tree', async () => {
      const el = await mount(field('', 'aria-label="Sites"'));
      await open(el);
      expect(page.getByRole('tree', { name: 'Sites' }).elements()).toHaveLength(1);
    });

    it('marks the picked item as selected', async () => {
      const el = await mount(field('value="nantes-1"'));
      await open(el);
      expect(page.getByRole('treeitem', { selected: true }).elements()).toEqual([
        el.querySelector('[value="nantes-1"]'),
      ]);
    });
  });

  describe('Keyboard interaction (APG combobox and tree view)', () => {
    for (const key of ['Enter', ' ', 'ArrowDown', 'ArrowUp']) {
      it(`opens with ${key === ' ' ? 'Space' : key} (WCAG 2.1.1 / RGAA 7.3)`, async () => {
        // A click on the label puts the focus on the field without opening it.
        // Not Tab: on macOS, it skips the buttons in WebKit.
        const el = await mount(
          `<label for="place">Place</label>${field().replace('label="Location"', 'id="place"')}`,
        );
        await userEvent.click(page.getByText('Place', { exact: true }));
        const shown = waitForEvent(el, 'after-show');
        await userEvent.keyboard(`{${key}}`);
        await shown;
        expect(focusedItem()).toBe('lyon');
      });
    }

    it('goes from the search box to the tree, and back from its first item', async () => {
      const el = await mount(field('searchable'));
      await open(el);
      expect(deepActiveElement()).toBe(searchBox().element());
      await userEvent.keyboard('{ArrowDown}');
      expect(focusedItem()).toBe('lyon');
      await userEvent.keyboard('{ArrowUp}');
      expect(deepActiveElement()).toBe(searchBox().element());
    });

    it('opens a branch with the arrow keys and picks with Enter', async () => {
      const el = await mount(field());
      await open(el);
      await userEvent.keyboard('{ArrowRight}');
      await settle(el);
      await userEvent.keyboard('{ArrowRight}{Enter}');
      expect(el.value).toBe('lyon-a');
    });

    it('closes with Escape and leaves the dialog around it open', async () => {
      const el = await mount(`<l-dialog open label="Move">${field('searchable')}</l-dialog>`);
      await open(el);
      await userEvent.keyboard('{Escape}');
      await settle(el);
      expect(expanded()).toBe(false);
      expect(host.querySelector('l-dialog')!.hasAttribute('open')).toBe(true);
    });
  });

  describe('Focus management', () => {
    it('opens on the picked item, its branches open (WCAG 2.4.3 / RGAA 12.8)', async () => {
      const el = await mount(field('value="lyon-a-2"'));
      await open(el);
      expect(focusedItem()).toBe('lyon-a-2');
    });

    it('returns to the field after a pick and after Escape (WCAG 2.4.3 / RGAA 12.8)', async () => {
      const el = await mount(field());
      await open(el);
      await userEvent.keyboard('{Enter}');
      await settle(el);
      expect(deepActiveElement()).toBe(trigger().element());
      await open(el);
      await userEvent.keyboard('{Escape}');
      await settle(el);
      expect(deepActiveElement()).toBe(trigger().element());
    });

    it('leaves the panel with Tab, which closes it (WCAG 2.1.2 / RGAA 12.9)', async () => {
      const el = await mount(`${field()}<input aria-label="Next field" />`);
      await open(el);
      await userEvent.tab();
      await waitUntil(() => !expanded());
      expect(expanded()).toBe(false);
      expect(deepActiveElement()).toBe(page.getByLabelText('Next field').element());
    });
  });
});
