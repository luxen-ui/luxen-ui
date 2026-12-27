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
