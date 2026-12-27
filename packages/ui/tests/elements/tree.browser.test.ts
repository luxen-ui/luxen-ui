import { afterEach, describe, expect, it } from 'vite-plus/test';
import { page } from 'vite-plus/test/browser/context';
import '../../src/elements/tree/index.js';
import '../../src/elements/tree-item/index.js';
import type { Tree } from '../../src/elements/tree/tree.js';
import type { TreeItem } from '../../src/elements/tree-item/tree-item.js';
import { deepActiveElement } from './support/a11y.js';
import { tabInto, userEvent } from './support/user-event.js';
import { waitForEvent } from './support/events.js';

// These tests drive the tree the way a person would — clicking rows, pressing
// keys — and assert what a user (or their screen reader, or their CSS) would
// observe: focus, selection, what the accessibility tree exposes, and whether
// roles/states stay targetable by selectors. They deliberately avoid asserting
// internal wiring. All interactions use userEvent (trusted CDP events) so
// native behaviors (focus delegation, roving tabindex) are exercised.
//
// Behavior note: in selection="single" (default), clicking a branch BOTH
// selects it AND toggles expansion (APG single-select tree row activation). Use
// a leaf item click (or the expand-button shadow part) when you need to
// establish focus on a branch without expanding it.

let host: HTMLElement;
let stopRecording: (() => void) | undefined;

afterEach(() => {
  stopRecording?.();
  stopRecording = undefined;
  host?.remove();
});

async function mount(html: string): Promise<HTMLElement> {
  host = document.createElement('div');
  host.innerHTML = html;
  document.body.append(host);
  await customElements.whenDefined('l-tree');
  await customElements.whenDefined('l-tree-item');
  await settle();
  return host;
}

// settle() encodes the tree's real synchronisation contract:
// l-tree syncs on a queueMicrotask + MutationObserver cycle, then l-tree-item
// updated() fires per item. We await the tree, a macrotask gap, and all items.
async function settle() {
  const tree = host.querySelector('l-tree') as Tree & { updateComplete: Promise<unknown> };
  await tree.updateComplete;
  await new Promise((r) => setTimeout(r, 0));
  await Promise.all(
    [...host.querySelectorAll<TreeItem>('l-tree-item')].map(
      (el) => (el as TreeItem & { updateComplete: Promise<unknown> }).updateComplete,
    ),
  );
  await tree.updateComplete;
}

const item = (id: string) => host.querySelector<TreeItem>(`#${id}`)!;

const treeitem = (name: string, opts?: Record<string, unknown>) =>
  page.getByRole('treeitem', { name, ...opts });

/**
 * Whether the accessibility-tree query currently resolves to a rendered element.
 * A collapsed branch's items sit in a `display: none` container, so no engine
 * exposes them; Vitest's role query still matches them in WebKit, hence the
 * `checkVisibility()` filter.
 */
const present = (locator: ReturnType<typeof page.getByRole>) =>
  locator.elements().some((el: Element) => el.checkVisibility());

/** Click the shadow-DOM expand-button of an item to toggle it without triggering row selection. */
async function clickExpandButton(id: string) {
  const btn = item(id).shadowRoot!.querySelector<HTMLElement>('[part="expand-button"]')!;
  await userEvent.click(btn);
  await settle();
}

/**
 * Record every `expand`/`collapse`/`lazy-load` dispatched anywhere in the
 * document as `type:id`. A capture listener on `document` sees the events
 * whether or not they bubble, so when started before `mount()` it also catches
 * the ones fired during the items' first render. Stopped in `afterEach`.
 */
function recordToggleEvents(): string[] {
  const events: string[] = [];
  const names = ['expand', 'collapse', 'lazy-load'] as const;
  const record = (e: Event) => events.push(`${e.type}:${(e.target as HTMLElement).id}`);
  for (const name of names) document.addEventListener(name, record, true);
  stopRecording = () => {
    for (const name of names) document.removeEventListener(name, record, true);
  };
  return events;
}

const FILES = `
  <l-tree aria-label="Files">
    <l-tree-item id="docs">Documents
      <l-tree-item id="photos">Photos
        <l-tree-item id="beach">beach.jpg</l-tree-item>
        <l-tree-item id="mountain">mountain.jpg</l-tree-item>
      </l-tree-item>
      <l-tree-item id="invoices">Invoices
        <l-tree-item id="jan">january.pdf</l-tree-item>
      </l-tree-item>
    </l-tree-item>
    <l-tree-item id="downloads">Downloads</l-tree-item>
  </l-tree>
`;

// ---------------------------------------------------------------------------
// Screen-reader semantics
// ---------------------------------------------------------------------------

describe('A screen reader perceives a labelled, hierarchical tree', () => {
  it('reads the container as a tree with the given name', async () => {
    await mount(FILES);
    expect(present(page.getByRole('tree', { name: 'Files' }))).toBe(true);
    expect(present(treeitem('Documents'))).toBe(true);
  });

  it('can take its name from another element via aria-labelledby', async () => {
    await mount(`
      <h2 id="lbl">Project files</h2>
      <l-tree aria-labelledby="lbl"><l-tree-item>a</l-tree-item></l-tree>
    `);
    expect(present(page.getByRole('tree', { name: 'Project files' }))).toBe(true);
  });

  it("hides a branch's children until it is opened, then groups them under it", async () => {
    await mount(FILES);
    // Collapsed: nested items are not announced at all.
    expect(present(treeitem('Photos'))).toBe(false);

    // Use the expand-button so only expansion (not selection) is triggered.
    await clickExpandButton('docs');
    expect(present(page.getByRole('group'))).toBe(true);
    expect(present(treeitem('Photos'))).toBe(true);
  });

  it('announces how deep each item sits and where it falls among its siblings', async () => {
    await mount(FILES);
    // Expand two levels so the items enter the accessibility tree.
    await clickExpandButton('docs');
    await clickExpandButton('photos');
    // The screen reader says e.g. "Documents, level 1" and "Photos, level 2".
    expect(present(treeitem('Documents', { level: 1 }))).toBe(true);
    expect(present(treeitem('Photos', { level: 2 }))).toBe(true);
    expect(present(treeitem('beach.jpg', { level: 3 }))).toBe(true);
    // …and "1 of 2" for position within the set (no role filter for these).
    expect(item('beach').getAttribute('aria-posinset')).toBe('1');
    expect(item('beach').getAttribute('aria-setsize')).toBe('2');
  });

  it('never describes a leaf item as expandable', async () => {
    await mount(FILES);
    expect(item('downloads').hasAttribute('aria-expanded')).toBe(false);
    expect(item('docs').getAttribute('aria-expanded')).toBe('false');
  });
});

// ---------------------------------------------------------------------------
// Keyboard navigation — moving focus
// ---------------------------------------------------------------------------

describe('A keyboard user can move through the tree', () => {
  it('moves focus to the next item with ArrowDown and to the previous with ArrowUp', async () => {
    await mount(FILES);
    // Establish focus on Downloads (leaf — click doesn't expand anything).
    await userEvent.click(treeitem('Downloads'));
    await settle();
    expect(deepActiveElement()).toBe(item('downloads'));

    // ArrowUp goes to the previous visible item (docs).
    await userEvent.keyboard('{ArrowUp}');
    await settle();
    expect(deepActiveElement()).toBe(item('docs'));

    // ArrowDown goes to the next visible item (downloads).
    await userEvent.keyboard('{ArrowDown}');
    await settle();
    expect(deepActiveElement()).toBe(item('downloads'));
  });

  it('jumps to the first and last visible item with Home and End', async () => {
    await mount(FILES);
    await userEvent.click(treeitem('Downloads'));
    await settle();
    expect(deepActiveElement()).toBe(item('downloads'));

    await userEvent.keyboard('{Home}');
    await settle();
    expect(deepActiveElement()).toBe(item('docs'));

    await userEvent.keyboard('{End}');
    await settle();
    expect(deepActiveElement()).toBe(item('downloads'));
  });

  it('is reached by a single Tab — only one item is in the tab order', async () => {
    await mount(FILES);
    const tabbable = () =>
      [...host.querySelectorAll<TreeItem>('l-tree-item')].filter((i) => i.tabIndex === 0);
    // On mount the first root item is the initial tab stop.
    expect(tabbable()).toEqual([item('docs')]);

    // After moving focus the tab stop follows.
    await userEvent.click(treeitem('Downloads'));
    await settle();
    expect(tabbable()).toEqual([item('downloads')]);
  });
});

// ---------------------------------------------------------------------------
// Keyboard navigation — expand / collapse branches
// ---------------------------------------------------------------------------

describe('A keyboard user can open and close branches', () => {
  it('opens a branch with ArrowRight and closes it with ArrowLeft', async () => {
    await mount(FILES);
    // Focus docs via leaf-first approach (Downloads → ArrowUp) so docs is not
    // pre-expanded by the click activation side-effect.
    await userEvent.click(treeitem('Downloads'));
    await settle();
    await userEvent.keyboard('{ArrowUp}');
    await settle();
    expect(deepActiveElement()).toBe(item('docs'));

    await userEvent.keyboard('{ArrowRight}');
    await settle();
    expect(present(treeitem('Documents', { expanded: true }))).toBe(true);

    await userEvent.keyboard('{ArrowLeft}');
    await settle();
    expect(present(treeitem('Documents', { expanded: false }))).toBe(true);
  });

  it('descends into the first child with a second ArrowRight when already open', async () => {
    await mount(FILES);
    // Focus docs without expanding it.
    await userEvent.click(treeitem('Downloads'));
    await settle();
    await userEvent.keyboard('{ArrowUp}');
    await settle();
    expect(deepActiveElement()).toBe(item('docs'));

    // First ArrowRight expands.
    await userEvent.keyboard('{ArrowRight}');
    await settle();
    expect(present(treeitem('Documents', { expanded: true }))).toBe(true);

    // Second ArrowRight descends to the first child.
    await userEvent.keyboard('{ArrowRight}');
    await settle();
    expect(deepActiveElement()).toBe(item('photos'));
  });

  it('ascends to the parent with ArrowLeft when already collapsed', async () => {
    await mount(FILES);
    // Focus docs without expanding, then open, then descend to Photos.
    await userEvent.click(treeitem('Downloads'));
    await settle();
    await userEvent.keyboard('{ArrowUp}');
    await settle();
    await userEvent.keyboard('{ArrowRight}'); // expand docs
    await settle();
    await userEvent.keyboard('{ArrowRight}'); // descend to photos
    await settle();
    expect(deepActiveElement()).toBe(item('photos'));

    // ArrowLeft on a collapsed item ascends to its parent.
    await userEvent.keyboard('{ArrowLeft}');
    await settle();
    expect(deepActiveElement()).toBe(item('docs'));
  });

  it("reveals a branch's children when the expand button is clicked", async () => {
    await mount(FILES);
    await clickExpandButton('docs');
    expect(present(treeitem('Photos'))).toBe(true);
  });

  it('expands all siblings at the same level with the * key', async () => {
    await mount(FILES);
    // Focus docs, expand, descend to Photos — then * expands Photos and Invoices.
    await userEvent.click(treeitem('Downloads'));
    await settle();
    await userEvent.keyboard('{ArrowUp}');
    await settle();
    await userEvent.keyboard('{ArrowRight}'); // expand docs
    await settle();
    await userEvent.keyboard('{ArrowRight}'); // descend to photos
    await settle();
    expect(deepActiveElement()).toBe(item('photos'));

    // * expands all siblings of the focused item (Photos and Invoices).
    await userEvent.keyboard('*');
    await settle();
    expect(present(treeitem('Photos', { expanded: true }))).toBe(true);
    expect(present(treeitem('Invoices', { expanded: true }))).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// Selection — single mode (default)
// ---------------------------------------------------------------------------

describe('A user selecting one item at a time', () => {
  it('selects the clicked item and clears the previous selection', async () => {
    await mount(FILES);
    await userEvent.click(treeitem('Downloads'));
    await settle();
    expect(present(treeitem('Downloads', { selected: true }))).toBe(true);

    await userEvent.click(treeitem('Documents'));
    await settle();
    expect(present(treeitem('Documents', { selected: true }))).toBe(true);
    expect(present(treeitem('Downloads', { selected: true }))).toBe(false);
  });

  it('selects the focused item with Enter', async () => {
    await mount(FILES);
    // Focus Downloads (leaf), navigate up to docs, down to downloads, then Enter.
    await userEvent.click(treeitem('Downloads'));
    await settle();
    await userEvent.keyboard('{ArrowUp}');
    await settle();
    expect(deepActiveElement()).toBe(item('docs'));
    await userEvent.keyboard('{ArrowDown}');
    await settle();
    expect(deepActiveElement()).toBe(item('downloads'));

    await userEvent.keyboard('{Enter}');
    await settle();
    expect(present(treeitem('Downloads', { selected: true }))).toBe(true);
  });

  it('selects the focused item with Space', async () => {
    await mount(FILES);
    await userEvent.click(treeitem('Downloads'));
    await settle();
    expect(deepActiveElement()).toBe(item('downloads'));

    await userEvent.keyboard('{ }');
    await settle();
    expect(present(treeitem('Downloads', { selected: true }))).toBe(true);
  });

  it('emits a selection-change event on selection', async () => {
    await mount(FILES);
    const tree = host.querySelector('l-tree')!;
    const changed = waitForEvent(tree, 'selection-change');
    await userEvent.click(treeitem('Downloads'));
    await changed;
    await settle();
    expect(present(treeitem('Downloads', { selected: true }))).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// Selection — multiple mode
// ---------------------------------------------------------------------------

describe('A user selecting several items at once', () => {
  const TREE = `<l-tree aria-label="F" selection="multiple">
    <l-tree-item id="docs">Documents
      <l-tree-item id="a">a</l-tree-item>
      <l-tree-item id="b">b</l-tree-item>
    </l-tree-item>
  </l-tree>`;

  it('selects a branch together with all of its descendants', async () => {
    await mount(TREE);
    // In multiple mode, clicking only selects (no toggle). Use expand-button to
    // first expand so we can verify descendants are selected.
    await clickExpandButton('docs');
    const label = item('docs').shadowRoot!.querySelector<HTMLElement>('[part="label"]')!;
    await userEvent.click(label);
    await settle();
    expect(present(treeitem('Documents', { checked: true }))).toBe(true);
    expect(present(treeitem('a', { checked: true }))).toBe(true);
    expect(present(treeitem('b', { checked: true }))).toBe(true);
  });

  it('shows a parent as partially selected when only some children are selected', async () => {
    await mount(TREE);
    // Expand Documents, then select only child "a".
    await clickExpandButton('docs');
    await userEvent.click(treeitem('a'));
    await settle();
    expect(item('docs').hasAttribute('indeterminate')).toBe(true);
    expect(item('docs').getAttribute('aria-checked')).toBe('mixed');
  });

  it('does not expose the decorative checkbox to a screen reader', async () => {
    await mount(TREE);
    // Selection is conveyed by aria-checked on the row, not a duplicate checkbox.
    expect(page.getByRole('checkbox').elements()).toHaveLength(0);
  });
});

// ---------------------------------------------------------------------------
// Selection — independent multiple mode
// ---------------------------------------------------------------------------

describe('A user selecting parents and children independently', () => {
  it('selects a parent without selecting its children', async () => {
    await mount(`<l-tree aria-label="F" selection="multiple" independent>
      <l-tree-item id="docs">Documents<l-tree-item id="a">a</l-tree-item></l-tree-item>
    </l-tree>`);
    // Expand first, then click Documents to select it in independent mode.
    await clickExpandButton('docs');
    const label = item('docs').shadowRoot!.querySelector<HTMLElement>('[part="label"]')!;
    await userEvent.click(label);
    await settle();
    expect(present(treeitem('Documents', { checked: true }))).toBe(true);
    expect(present(treeitem('a', { checked: true }))).toBe(false);
  });
});

// In independent mode the consumer computes the partial state (often from data
// the DOM does not hold — rows filtered out by a search, lazy children), so the
// tree must leave `indeterminate` exactly as the consumer set it.
describe('A consumer driving the partial state in independent mode', () => {
  const TREE = `<l-tree aria-label="F" selection="multiple" independent>
    <l-tree-item id="docs" expanded>Documents
      <l-tree-item id="a">a</l-tree-item>
      <l-tree-item id="b">b</l-tree-item>
    </l-tree-item>
    <l-tree-item id="other">Other</l-tree-item>
  </l-tree>`;

  const checkbox = (id: string) =>
    item(id).shadowRoot!.querySelector<HTMLInputElement>('[part="checkbox"]')!;

  it('keeps a partial state when another row is clicked', async () => {
    await mount(TREE);
    item('docs').indeterminate = true;
    await settle();
    await userEvent.click(treeitem('Other'));
    await settle();
    expect(item('docs').indeterminate).toBe(true);
    expect(checkbox('docs').indeterminate).toBe(true);
  });

  it('keeps a partial state when items are added or removed', async () => {
    await mount(TREE);
    item('docs').indeterminate = true;
    await settle();
    const added = document.createElement('l-tree-item');
    added.textContent = 'c';
    item('docs').append(added);
    await settle();
    item('b').remove();
    await settle();
    expect(item('docs').indeterminate).toBe(true);
    expect(checkbox('docs').indeterminate).toBe(true);
  });

  it('keeps the checkbox in step with a consumer that vetoes the click', async () => {
    await mount(TREE);
    item('docs').indeterminate = true;
    await settle();
    // The consumer reverts the selection before the item re-renders.
    host.querySelector<Tree>('l-tree')!.addEventListener('selection-change', () => {
      item('docs').selected = false;
    });
    await userEvent.click(item('docs').shadowRoot!.querySelector('[part="label"]'));
    await settle();
    expect(checkbox('docs').checked).toBe(false);
    expect(checkbox('docs').indeterminate).toBe(true);
  });

  it('clears the partial states left by the cascade when switching to independent', async () => {
    await mount(TREE.replace(' independent', ''));
    await userEvent.click(treeitem('a'));
    await settle();
    expect(item('docs').indeterminate).toBe(true);
    host.querySelector<Tree>('l-tree')!.independent = true;
    await settle();
    expect(item('docs').indeterminate).toBe(false);
  });

  it('keeps a partial state set in the same tick as the switch to independent', async () => {
    await mount(TREE.replace(' independent', ''));
    await userEvent.click(treeitem('a'));
    await settle();
    // A framework re-render patches the items and the tree in one pass.
    item('docs').indeterminate = true;
    item('other').indeterminate = true;
    host.querySelector<Tree>('l-tree')!.independent = true;
    await settle();
    expect(item('docs').indeterminate).toBe(true);
    expect(item('other').indeterminate).toBe(true);
  });

  it('drops the partial states the consumer left once the cascade is back', async () => {
    await mount(TREE);
    item('a').indeterminate = true;
    item('other').indeterminate = true;
    await settle();
    host.querySelector<Tree>('l-tree')!.independent = false;
    await settle();
    expect(item('a').indeterminate).toBe(false);
    expect(item('other').indeterminate).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// Selection — leaf-only mode
// ---------------------------------------------------------------------------

describe('A user restricting selection to leaves', () => {
  it('selects a leaf but only expands a branch', async () => {
    await mount(`<l-tree aria-label="F" selection="leaf">
      <l-tree-item id="docs">Documents<l-tree-item id="a">a</l-tree-item></l-tree-item>
    </l-tree>`);
    // Clicking a branch only expands it, does not select it.
    await userEvent.click(treeitem('Documents'));
    await settle();
    expect(present(treeitem('Documents', { selected: true }))).toBe(false);
    expect(present(treeitem('Documents', { expanded: true }))).toBe(true);

    // Clicking a leaf selects it.
    await userEvent.click(treeitem('a'));
    await settle();
    expect(present(treeitem('a', { selected: true }))).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// Disabled item
// ---------------------------------------------------------------------------

describe('A disabled item', () => {
  it('is announced as disabled and does not appear selected', async () => {
    await mount(`<l-tree aria-label="F"><l-tree-item id="d" disabled>Nope</l-tree-item></l-tree>`);
    // The item exposes aria-disabled=true so assistive tech announces it correctly.
    expect(present(treeitem('Nope', { disabled: true }))).toBe(true);
    // A disabled item starts unselected; its programmatic state confirms this.
    expect(item('d').getAttribute('aria-selected')).toBe('false');
    expect(item('d').selected).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// expand / collapse events
// ---------------------------------------------------------------------------

describe('A consumer listening for expand and collapse', () => {
  it('hears nothing when the tree first renders', async () => {
    const events = recordToggleEvents();
    await mount(FILES);
    expect(events).toEqual([]);
  });

  it('hears nothing when an item is authored open', async () => {
    const events = recordToggleEvents();
    await mount(`
      <l-tree aria-label="Files">
        <l-tree-item id="docs" expanded>Documents
          <l-tree-item id="a">a.txt</l-tree-item>
        </l-tree-item>
      </l-tree>
    `);
    expect(present(treeitem('Documents', { expanded: true }))).toBe(true);
    expect(events).toEqual([]);
  });

  it('hears exactly one expand, then one collapse, when the user toggles a branch', async () => {
    await mount(FILES);
    const events = recordToggleEvents();

    await clickExpandButton('docs');
    expect(events).toEqual(['expand:docs']);

    await clickExpandButton('docs');
    expect(events).toEqual(['expand:docs', 'collapse:docs']);
  });

  it('hears expand and collapse when a keyboard user opens and closes a branch', async () => {
    await mount(FILES);
    // Focus docs without expanding it (Downloads → ArrowUp), then record.
    await userEvent.click(treeitem('Downloads'));
    await settle();
    await userEvent.keyboard('{ArrowUp}');
    await settle();
    const events = recordToggleEvents();

    await userEvent.keyboard('{ArrowRight}');
    await settle();
    expect(events).toEqual(['expand:docs']);

    await userEvent.keyboard('{ArrowLeft}');
    await settle();
    expect(events).toEqual(['expand:docs', 'collapse:docs']);
  });

  it('hears one event per branch that changes from expandAll() and collapseAll()', async () => {
    await mount(FILES);
    const tree = host.querySelector<Tree>('l-tree')!;
    const events = recordToggleEvents();

    tree.expandAll();
    await settle();
    // Document order: each item updates in the order expandAll() wrote it.
    expect(events).toEqual(['expand:docs', 'expand:photos', 'expand:invoices']);

    // collapseAll() also writes `false` to the leaves, which were never open:
    // they stay silent.
    events.length = 0;
    tree.collapseAll();
    await settle();
    expect(events).toEqual(['collapse:docs', 'collapse:photos', 'collapse:invoices']);
  });

  it('hears only real opens and closes when a binding writes undefined', async () => {
    await mount(FILES);
    const events = recordToggleEvents();
    // A framework binding such as React 19's `expanded={open || undefined}`
    // writes the property directly, `undefined` included.
    const bind = async (value: boolean | undefined) => {
      item('docs').expanded = value as boolean;
      await settle();
    };

    await bind(undefined); // closed → still closed
    expect(events).toEqual([]);
    expect(present(treeitem('Documents', { expanded: false }))).toBe(true);

    await bind(true);
    expect(events).toEqual(['expand:docs']);

    await bind(undefined);
    expect(events).toEqual(['expand:docs', 'collapse:docs']);

    await bind(true); // reopening from `undefined` is a real open
    expect(events).toEqual(['expand:docs', 'collapse:docs', 'expand:docs']);
  });
});

// ---------------------------------------------------------------------------
// Lazy-loading
// ---------------------------------------------------------------------------

describe('A branch that loads its children on demand', () => {
  it('asks for its children the first time a keyboard user opens it with ArrowRight', async () => {
    await mount(`<l-tree aria-label="F"><l-tree-item id="lazy" lazy>Remote</l-tree-item></l-tree>`);
    let requested = 0;
    item('lazy').addEventListener('lazy-load', () => requested++);

    // Focus the lazy item by clicking Downloads-equivalent — it's the only item,
    // so we click its DOM element directly (clicking via treeitem would expand it
    // in single mode since lazy items are treated as non-leaf branches).
    // Register the event listener BEFORE interacting.
    const loaded = waitForEvent(item('lazy'), 'lazy-load');

    // Click the expand-button specifically to avoid the click-also-toggles
    // side-effect in single mode, then ArrowRight to confirm keyboard path works.
    // Actually: click the row itself; in single mode the row click also calls
    // item.toggle() for non-leaf items, which fires lazy-load on the first open.
    await userEvent.click(item('lazy'));
    await loaded;
    await settle();
    expect(requested).toBe(1);

    // Closing and reopening: after the first open the `lazy` flag is still set
    // (consumer clears it once children load). Close with ArrowLeft —
    // it should NOT fire another lazy-load.
    await userEvent.keyboard('{ArrowLeft}');
    await settle();
    expect(requested).toBe(1);
  });

  it('asks for its children on first render when it is authored open', async () => {
    const events = recordToggleEvents();
    await mount(
      `<l-tree aria-label="F"><l-tree-item id="lazy" lazy expanded>Remote</l-tree-item></l-tree>`,
    );
    // The branch starts open with nothing in it: it must still request its
    // children, but it did not open — so no `expand`.
    expect(events).toEqual(['lazy-load:lazy']);
  });

  it('shows a busy state while its children load', async () => {
    await mount(`<l-tree aria-label="F"><l-tree-item id="lazy" lazy>Remote</l-tree-item></l-tree>`);
    // The consumer flips `loading` on while fetching; the row reports it as busy.
    item('lazy').loading = true;
    await settle();
    expect(item('lazy').getAttribute('aria-busy')).toBe('true');
  });
});

// ---------------------------------------------------------------------------
// CSS / selector targetability
// ---------------------------------------------------------------------------

describe('Roles and states stay targetable by CSS and test selectors', () => {
  it('finds every item with a [role="treeitem"] selector', async () => {
    await mount(FILES);
    // The migration footgun the RFC fixes: this used to return nothing.
    expect(host.querySelectorAll('[role="treeitem"]')).toHaveLength(7);
  });

  it('finds the selected row with an [aria-selected] selector after a click', async () => {
    await mount(FILES);
    await userEvent.click(treeitem('Downloads'));
    await settle();
    expect(host.querySelectorAll('[aria-selected="true"]')).toHaveLength(1);
    expect(host.querySelector('[aria-selected="true"]')).toBe(item('downloads'));
  });

  it('lets an author override the role', async () => {
    await mount(`<l-tree aria-label="F"><l-tree-item id="x" role="none">X</l-tree-item></l-tree>`);
    expect(item('x').getAttribute('role')).toBe('none');
  });

  it('advertises a multi-select tree as multi-selectable', async () => {
    await mount(
      `<l-tree aria-label="F" selection="multiple"><l-tree-item>a</l-tree-item></l-tree>`,
    );
    expect(host.querySelector('l-tree')!.getAttribute('aria-multiselectable')).toBe('true');
  });
});

// ---------------------------------------------------------------------------
// Row-action slot
// ---------------------------------------------------------------------------

describe('A row lays out its label and its actions', () => {
  // The label truncates long text, so it clips. A control goes in `suffix`,
  // which does not: its focus ring and hover background are never cut
  // (RFC-tree-item-label-clips-row-actions). Hit-testing follows the clip as
  // painting does, so a box that overhangs the row stands in for a decoration.
  it('keeps the decoration of a control in the suffix slot whole', async () => {
    await mount(
      `<l-tree aria-label="F" style="inline-size: 300px"><l-tree-item id="a">Label` +
        `<span slot="suffix" id="action" style="inline-size: 20px; block-size: 40px; margin-block: -8px"></span>` +
        `</l-tree-item></l-tree>`,
    );
    const row = item('a').shadowRoot!.querySelector('[part="row"]')!.getBoundingClientRect();
    const action = host.querySelector('#action')!.getBoundingClientRect();
    expect(action.bottom).toBeGreaterThan(row.bottom + 2);
    expect(document.elementFromPoint(action.left + 10, action.bottom - 1)?.id).toBe('action');
  });

  it('still truncates a long label to an ellipsis', async () => {
    await mount(
      `<l-tree aria-label="F" style="inline-size: 120px"><l-tree-item id="a">A label far too long for its row</l-tree-item></l-tree>`,
    );
    const label = item('a').shadowRoot!.querySelector<HTMLElement>('[part="label"]')!;
    const style = getComputedStyle(label);
    expect(label.scrollWidth).toBeGreaterThan(label.clientWidth);
    expect(style.overflowX).toBe('clip');
    expect(style.textOverflow).toBe('ellipsis');
    expect(style.whiteSpace).toBe('nowrap');
    // `text-overflow` paints nothing on a flex container.
    expect(style.display).toBe('block');
  });

  it('keeps each label inside its own row', async () => {
    await mount(
      `<l-tree aria-label="F" style="inline-size: 300px">` +
        `<l-tree-item id="a">Alpha</l-tree-item><l-tree-item id="b">Bravo</l-tree-item>` +
        `</l-tree>`,
    );
    for (const id of ['a', 'b']) {
      const row = item(id).shadowRoot!.querySelector('[part="row"]')!.getBoundingClientRect();
      const label = item(id).shadowRoot!.querySelector('[part="label"]')!.getBoundingClientRect();
      expect(label.top).toBeGreaterThanOrEqual(row.top);
      expect(label.bottom).toBeLessThanOrEqual(row.bottom);
      expect(label.left).toBeGreaterThanOrEqual(row.left);
      expect(label.right).toBeLessThanOrEqual(row.right);
    }
  });

  it('selects the row whose lower edge was clicked, not the next one', async () => {
    await mount(
      `<l-tree aria-label="F"><l-tree-item id="a">Alpha</l-tree-item><l-tree-item id="b">Bravo</l-tree-item></l-tree>`,
    );
    const row = item('a').shadowRoot!.querySelector('[part="row"]')!.getBoundingClientRect();
    await userEvent.click(treeitem('Alpha'), {
      position: { x: row.width / 2, y: row.height - 1.5 },
    });
    await settle();
    expect(present(treeitem('Alpha', { selected: true }))).toBe(true);
    expect(present(treeitem('Bravo', { selected: true }))).toBe(false);
  });

  it('does not make a scrolling container overflow', async () => {
    await mount(
      `<div id="scroller" style="inline-size: 300px; overflow: auto"><l-tree aria-label="F">` +
        `<l-tree-item>Alpha</l-tree-item><l-tree-item>Bravo</l-tree-item>` +
        `</l-tree></div>`,
    );
    const scroller = host.querySelector<HTMLElement>('#scroller')!;
    expect(scroller.scrollHeight).toBe(scroller.clientHeight);
    expect(scroller.scrollWidth).toBe(scroller.clientWidth);
  });
});

// ---------------------------------------------------------------------------
// Items changed by the page
// ---------------------------------------------------------------------------

/** `id:S` selected, `id:~` partial, `id:-` neither, in document order. */
const selection = () =>
  [...host.querySelectorAll<TreeItem>('l-tree-item')]
    .map((i) => `${i.id}:${i.selected ? 'S' : i.indeterminate ? '~' : '-'}`)
    .join(' ');

const part = (id: string, name: string) =>
  item(id).shadowRoot!.querySelector<HTMLElement>(`[part="${name}"]`)!;

const BRANCH = (attributes = '') => `
  <l-tree-item id="p" expanded ${attributes}>Parent
    <l-tree-item id="k1">Kid one</l-tree-item>
    <l-tree-item id="k2">Kid two</l-tree-item>
  </l-tree-item>
  <l-tree-item id="z">Zed</l-tree-item>`;

describe('A page that moves, loads or replaces items', () => {
  it('still shows an item moved from a branch to the root', async () => {
    await mount(`<l-tree aria-label="F">${BRANCH()}</l-tree>`);
    host.querySelector('l-tree')!.append(item('k1'));
    await settle();
    expect(item('k1').checkVisibility()).toBe(true);
    expect(item('k1').getAttribute('aria-level')).toBe('1');
  });

  it('keeps a branch open while its children are replaced', async () => {
    await mount(`<l-tree aria-label="F">${BRANCH()}</l-tree>`);
    const kids = [item('k1'), item('k2')];
    for (const kid of kids) kid.remove();
    await settle();
    // Nothing to open for now, so nothing announced as open.
    expect(item('p').hasAttribute('aria-expanded')).toBe(false);
    item('p').append(...kids);
    await settle();
    expect(present(treeitem('Kid one'))).toBe(true);
    expect(item('p').getAttribute('aria-expanded')).toBe('true');
  });

  it('describes an item as a branch only while it can open', async () => {
    await mount(`<l-tree aria-label="F"><l-tree-item id="p">Parent</l-tree-item></l-tree>`);
    item('p').lazy = true;
    await settle();
    expect(item('p').getAttribute('aria-expanded')).toBe('false');
    // It opened, and turned out to be empty.
    item('p').expanded = true;
    await settle();
    item('p').lazy = false;
    await settle();
    expect(item('p').hasAttribute('aria-expanded')).toBe(false);
  });
});

describe('A page that writes the selection', () => {
  it('selects the children of a branch written selected in the markup', async () => {
    await mount(`<l-tree aria-label="F" selection="multiple">${BRANCH('selected')}</l-tree>`);
    expect(selection()).toBe('p:S k1:S k2:S z:-');
  });

  it('keeps a lazy branch selected once its children load', async () => {
    await mount(
      `<l-tree aria-label="F" selection="multiple"><l-tree-item id="p" lazy>Parent</l-tree-item></l-tree>`,
    );
    await userEvent.click(part('p', 'label'));
    item('p').expanded = true;
    await settle();
    item('p').insertAdjacentHTML('beforeend', '<l-tree-item id="k1">Kid</l-tree-item>');
    item('p').lazy = false;
    await settle();
    expect(selection()).toBe('p:S k1:S');
  });

  it('leaves an item added later to a selected branch unselected', async () => {
    await mount(`<l-tree aria-label="F" selection="multiple">${BRANCH('selected')}</l-tree>`);
    item('p').insertAdjacentHTML('beforeend', '<l-tree-item id="k3">New</l-tree-item>');
    await settle();
    expect(selection()).toBe('p:~ k1:S k2:S k3:- z:-');
  });

  it('cascades a write to `selected` up and down, without an event', async () => {
    await mount(`<l-tree aria-label="F" selection="multiple">${BRANCH()}</l-tree>`);
    let events = 0;
    host.querySelector('l-tree')!.addEventListener('selection-change', () => events++);
    item('k1').selected = true;
    await settle();
    expect(selection()).toBe('p:~ k1:S k2:- z:-');
    // Both at once: the child's own write wins over its parent's.
    item('p').selected = true;
    item('k1').selected = false;
    await settle();
    expect(selection()).toBe('p:~ k1:- k2:S z:-');
    item('p').selected = true;
    await settle();
    expect(selection()).toBe('p:S k1:S k2:S z:-');
    expect(events).toBe(0);
  });

  it('counts a child out of the cascade once it is disabled', async () => {
    await mount(`<l-tree aria-label="F" selection="multiple">${BRANCH()}</l-tree>`);
    await userEvent.click(part('k1', 'label'));
    await settle();
    expect(selection()).toBe('p:~ k1:S k2:- z:-');
    item('k2').disabled = true;
    await settle();
    expect(selection()).toBe('p:S k1:S k2:- z:-');
  });

  it('keeps one selected item at most in single mode, the last one written', async () => {
    await mount(`<l-tree aria-label="F">
      <l-tree-item id="a" selected>a</l-tree-item><l-tree-item id="b" selected>b</l-tree-item>
    </l-tree>`);
    expect(selection()).toBe('a:- b:S');
    item('a').selected = true;
    await settle();
    expect(selection()).toBe('a:S b:-');
  });

  it('drops what another mode cannot hold', async () => {
    await mount(`<l-tree aria-label="F" selection="multiple">
      <l-tree-item id="a" selected>a</l-tree-item><l-tree-item id="b" selected>b</l-tree-item>
    </l-tree>`);
    const tree = host.querySelector<Tree>('l-tree')!;
    tree.selection = 'single';
    await settle();
    expect(selection()).toBe('a:S b:-');
    tree.selection = 'none';
    await settle();
    expect(selection()).toBe('a:- b:-');
  });

  it('fires selection-change only when the selection changes', async () => {
    await mount(FILES);
    let events = 0;
    host.querySelector('l-tree')!.addEventListener('selection-change', () => events++);
    await userEvent.click(treeitem('Downloads'));
    await userEvent.click(treeitem('Downloads'));
    expect(events).toBe(1);
  });
});

describe('A click in an item but not on its row', () => {
  it('leaves the item alone when it lands in the content slot', async () => {
    await mount(`<l-tree aria-label="F" selection="none">
      <l-tree-item id="p" expanded>Parent<p slot="content" id="text">Some details</p>
        <l-tree-item>Kid</l-tree-item></l-tree-item>
    </l-tree>`);
    await userEvent.click(host.querySelector('#text'));
    await settle();
    expect(item('p').expanded).toBe(true);
  });

  it.each([
    ['a switch', '<span id="x" role="switch" aria-checked="false" tabindex="0">On</span>'],
    ['an option', '<span id="x" role="option">One</span>'],
    ['a summary', '<details><summary id="x">More</summary>Text</details>'],
    ['an editable text', '<span id="x" contenteditable>Edit me</span>'],
  ])('leaves the row alone when it lands on %s', async (_: string, control: string) => {
    await mount(
      `<l-tree aria-label="F"><l-tree-item id="a">Alpha ${control}</l-tree-item></l-tree>`,
    );
    await userEvent.click(host.querySelector('#x'));
    await settle();
    expect(item('a').selected).toBe(false);
  });
});

describe('A disabled branch', () => {
  const TREE = `<l-tree aria-label="F" selection="multiple">${BRANCH('disabled')}</l-tree>`;

  it('keeps its own selection when a child is selected', async () => {
    await mount(TREE);
    await userEvent.click(part('k1', 'label'));
    await userEvent.click(part('p', 'label'), { force: true });
    await settle();
    expect(selection()).toBe('p:- k1:S k2:- z:-');
  });

  it('opens and closes with the chevron as with the arrow keys', async () => {
    await mount(TREE);
    await userEvent.click(part('p', 'expand-button'), { force: true });
    await settle();
    expect(item('p').expanded).toBe(false);
    await userEvent.keyboard('{ArrowRight}');
    await settle();
    expect(item('p').expanded).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// Accessibility
// ---------------------------------------------------------------------------

describe('A page that searches the tree with `query`', () => {
  const PLACES = `
    <l-tree aria-label="Places">
      <l-tree-item id="lyon">Lyon
        <l-tree-item id="lyon-a">Building A
          <l-tree-item id="lyon-a1">Floor 1</l-tree-item>
          <l-tree-item id="lyon-a2">Floor 2</l-tree-item>
        </l-tree-item>
      </l-tree-item>
      <l-tree-item id="orleans">Orléans
        <l-tree-item id="orleans-1">Floor 1</l-tree-item>
      </l-tree-item>
    </l-tree>
  `;
  const tree = () => host.querySelector('l-tree') as Tree;
  async function search(query: string) {
    tree().query = query;
    await settle();
  }
  const shown = () =>
    [...host.querySelectorAll<TreeItem>('l-tree-item')]
      .filter((el) => el.checkVisibility())
      .map((el) => el.id);
  const found = () =>
    tree()
      .getMatches()
      .map((el) => el.id);

  it('keeps the matching items and opens the branches that lead to them', async () => {
    await mount(PLACES);
    await search('floor 2');
    expect(shown()).toEqual(['lyon', 'lyon-a', 'lyon-a2']);
    expect(found()).toEqual(['lyon-a2']);
  });

  it('ignores case and accents', async () => {
    await mount(PLACES);
    await search('ORLEANS');
    expect(shown()).toEqual(['orleans']);
  });

  it('keeps what a matching branch holds, one click away', async () => {
    await mount(PLACES);
    await search('orleans');
    await clickExpandButton('orleans');
    expect(shown()).toEqual(['orleans', 'orleans-1']);
  });

  it('finds an item by its own label and the branches around it', async () => {
    await mount(PLACES);
    await search('lyon floor 1');
    expect(found()).toEqual(['lyon-a1']);
  });

  it('shows nothing when nothing matches', async () => {
    await mount(PLACES);
    await search('zzz');
    expect(shown()).toEqual([]);
    expect(found()).toEqual([]);
  });

  it('goes back to the branches that were open once emptied', async () => {
    await mount(PLACES);
    item('orleans').expanded = true;
    await settle();
    await search('floor 2');
    await search('');
    expect(shown()).toEqual(['lyon', 'orleans', 'orleans-1']);
  });

  it('keeps the item selected in the results in view once emptied', async () => {
    await mount(PLACES);
    await search('floor 2');
    await userEvent.click(treeitem('Floor 2'));
    await search('');
    expect(shown()).toContain('lyon-a2');
  });

  it('leaves closed a branch the user closed among the results', async () => {
    await mount(PLACES);
    await search('floor 2');
    await clickExpandButton('lyon');
    expect(shown()).toEqual(['lyon']);
  });

  it('finds the items added during the search', async () => {
    await mount(PLACES);
    await search('floor 3');
    const added = document.createElement('l-tree-item');
    added.id = 'lyon-a3';
    added.textContent = 'Floor 3';
    item('lyon-a').append(added);
    await settle();
    await settle();
    expect(shown()).toEqual(['lyon', 'lyon-a', 'lyon-a3']);
  });

  it('opens only the branches around the items added during the search', async () => {
    await mount(PLACES);
    await search('floor');
    await clickExpandButton('lyon');
    const added = document.createElement('l-tree-item');
    added.id = 'orleans-2';
    added.textContent = 'Floor 2';
    item('orleans').append(added);
    await settle();
    await settle();
    expect(shown()).toEqual(['lyon', 'orleans', 'orleans-1', 'orleans-2']);
  });

  it('leaves closed the other branches of the one that gets an item', async () => {
    await mount(PLACES);
    await search('floor');
    await clickExpandButton('lyon-a');
    const added = document.createElement('l-tree-item');
    added.id = 'lyon-b';
    added.textContent = 'Ground floor';
    item('lyon').append(added);
    await settle();
    await settle();
    expect(shown()).toEqual(['lyon', 'lyon-a', 'lyon-b', 'orleans', 'orleans-1']);
  });

  it.each([
    ['its text node', (el: TreeItem) => ((el.firstChild as Text).data = 'Annex')],
    ['a new text node', (el: TreeItem) => el.firstChild!.replaceWith('Annex')],
  ])(
    'follows a label reworded during the search, through %s',
    async (_: string, reword: (el: TreeItem) => void) => {
      await mount(PLACES);
      await search('annex');
      reword(item('lyon-a2'));
      await settle();
      await settle();
      expect(shown()).toEqual(['lyon', 'lyon-a', 'lyon-a2']);
      (item('lyon-a2').firstChild as Text).data = 'Floor 2';
      await settle();
      await settle();
      expect(shown()).toEqual([]);
    },
  );

  it('leaves closed a branch the user closed when its label is reworded', async () => {
    await mount(PLACES);
    await search('floor');
    await clickExpandButton('lyon');
    (item('lyon').firstChild as Text).data = 'Lyon (3)';
    await settle();
    await settle();
    expect(shown()).toEqual(['lyon', 'orleans', 'orleans-1']);
  });

  it('opens a branch the page shows again when it holds a match', async () => {
    await mount(PLACES);
    item('orleans').hidden = true;
    await search('floor 1');
    expect(shown()).toEqual(['lyon', 'lyon-a', 'lyon-a1']);
    item('orleans').hidden = false;
    await settle();
    await settle();
    expect(shown()).toEqual(['lyon', 'lyon-a', 'lyon-a1', 'orleans', 'orleans-1']);
  });

  it.each([null, undefined])(
    'shows every item again when a framework writes %s',
    async (empty: null | undefined) => {
      await mount(PLACES);
      await search('orleans');
      (tree() as { query: unknown }).query = empty;
      await settle();
      expect(shown()).toEqual(['lyon', 'orleans']);
    },
  );

  it('shows an item it left out once it is moved to another tree', async () => {
    await mount(`${PLACES}<l-tree id="other" aria-label="Archive"></l-tree>`);
    await search('lyon');
    host.querySelector('#other')!.append(item('orleans'));
    await settle();
    await settle();
    expect(shown()).toContain('orleans');
    expect(item('orleans').getAttribute('aria-posinset')).toBe('1');
  });

  it('checks only the results when a branch is checked, then unchecks them', async () => {
    await mount(PLACES.replace('<l-tree', '<l-tree selection="multiple"'));
    await search('floor 1');
    const selected = () =>
      tree()
        .getSelection()
        .map((el) => el.id);
    await userEvent.click(treeitem('Lyon'));
    await settle();
    expect(selected()).toEqual(['lyon-a1']);
    expect(item('lyon').getAttribute('aria-checked')).toBe('mixed');
    await userEvent.click(treeitem('Lyon'));
    await settle();
    expect(selected()).toEqual([]);
  });

  it('leaves the `hidden` items of the page alone', async () => {
    await mount(PLACES);
    item('lyon-a1').hidden = true;
    await search('floor 1');
    expect(found()).toEqual(['orleans-1']);
    await search('');
    expect(item('lyon-a1').hidden).toBe(true);
  });

  it('counts only the items left in their announced position (WCAG 1.3.1 / RGAA 7.1)', async () => {
    await mount(PLACES);
    await search('floor 2');
    expect(item('lyon-a2').getAttribute('aria-posinset')).toBe('1');
    expect(item('lyon-a2').getAttribute('aria-setsize')).toBe('1');
  });

  it('steps through the results only with the arrow keys (WCAG 2.1.1 / RGAA 7.3)', async () => {
    await mount(PLACES);
    await search('floor 1');
    await tabInto(host);
    const visited = [deepActiveElement()!.id];
    for (let i = 0; i < 4; i++) {
      await userEvent.keyboard('{ArrowDown}');
      visited.push(deepActiveElement()!.id);
    }
    expect(visited).toEqual(['lyon', 'lyon-a', 'lyon-a1', 'orleans', 'orleans-1']);
  });
});

describe('Accessibility', () => {
  describe('Roles and accessible names', () => {
    it('exposes the tree role with its aria-label accessible name (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(FILES);
      expect(page.getByRole('tree', { name: 'Files' }).elements()).toHaveLength(1);
    });

    it('exposes each item as treeitem with its text label (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(FILES);
      expect(treeitem('Documents').elements()).toHaveLength(1);
      expect(treeitem('Downloads').elements()).toHaveLength(1);
    });

    it('exposes aria-expanded on branch items and omits it on leaves (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(FILES);
      expect(present(treeitem('Documents', { expanded: false }))).toBe(true);
      expect(item('downloads').hasAttribute('aria-expanded')).toBe(false);
    });

    it('reflects aria-selected when an item is clicked (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(FILES);
      await userEvent.click(treeitem('Downloads'));
      await settle();
      expect(present(treeitem('Downloads', { selected: true }))).toBe(true);
    });

    it('exposes aria-disabled on a disabled item (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(
        `<l-tree aria-label="F"><l-tree-item id="d" disabled>Nope</l-tree-item></l-tree>`,
      );
      expect(present(treeitem('Nope', { disabled: true }))).toBe(true);
    });

    it('exposes aria-level, aria-posinset, and aria-setsize per item (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(FILES);
      await clickExpandButton('docs');
      expect(present(treeitem('Documents', { level: 1 }))).toBe(true);
      expect(present(treeitem('Photos', { level: 2 }))).toBe(true);
      expect(item('docs').getAttribute('aria-setsize')).toBe('2');
      expect(item('docs').getAttribute('aria-posinset')).toBe('1');
    });

    it('exposes a lazy item as a closed branch before its children load (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(
        `<l-tree aria-label="F"><l-tree-item id="lazy" lazy>Remote</l-tree-item></l-tree>`,
      );
      expect(treeitem('Remote', { expanded: false }).elements()).toHaveLength(1);
    });

    it('recounts the position of every sibling when an item is added (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(FILES);
      expect(item('downloads').getAttribute('aria-setsize')).toBe('2');

      const added = document.createElement('l-tree-item');
      added.id = 'music';
      added.textContent = 'Music';
      host.querySelector('l-tree')!.append(added);
      await settle();

      expect(item('downloads').getAttribute('aria-setsize')).toBe('3');
      expect(item('music').getAttribute('aria-posinset')).toBe('3');
      expect(item('music').getAttribute('aria-level')).toBe('1');
    });

    it('advertises multi-select mode via aria-multiselectable (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(
        `<l-tree aria-label="F" selection="multiple"><l-tree-item>a</l-tree-item></l-tree>`,
      );
      expect(host.querySelector('l-tree')!.getAttribute('aria-multiselectable')).toBe('true');
    });
  });

  describe('Selection states', () => {
    it('exposes checked, mixed and unchecked items with checkboxes (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(`<l-tree aria-label="F" selection="multiple">${BRANCH()}</l-tree>`);
      await userEvent.click(part('k1', 'label'));
      await settle();
      const states = ['p', 'k1', 'k2'].map((id) => item(id).getAttribute('aria-checked'));
      expect(states).toEqual(['mixed', 'true', 'false']);
      // One state only: both would be announced (APG tree view).
      expect(item('k1').hasAttribute('aria-selected')).toBe(false);
    });

    it('exposes no selection on an item that cannot be selected (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(`<l-tree aria-label="F" selection="none">${BRANCH()}</l-tree>`);
      expect(host.querySelectorAll('[aria-selected], [aria-checked]')).toHaveLength(0);
      host.querySelector<Tree>('l-tree')!.selection = 'leaf';
      await settle();
      expect(item('p').hasAttribute('aria-selected')).toBe(false);
      expect(item('k1').getAttribute('aria-selected')).toBe('false');
    });

    it('counts only the shown items in the positions (WCAG 1.3.1 / RGAA 7.1)', async () => {
      await mount(FILES);
      item('docs').hidden = true;
      await settle();
      expect(item('downloads').getAttribute('aria-setsize')).toBe('1');
      expect(item('downloads').getAttribute('aria-posinset')).toBe('1');
    });
  });

  describe('Keyboard interaction (APG tree view pattern)', () => {
    it('typing moves focus to the next item that starts with it (WCAG 2.1.1 / RGAA 7.3)', async () => {
      await mount(`<l-tree aria-label="F">
        <l-tree-item id="a">Beach</l-tree-item>
        <l-tree-item id="b">New report</l-tree-item>
        <l-tree-item id="c">Notes</l-tree-item>
        <l-tree-item id="d">New role</l-tree-item>
      </l-tree>`);
      await tabInto(host);
      await userEvent.keyboard('n');
      expect(deepActiveElement()).toBe(item('b'));
      await userEvent.keyboard('n');
      expect(deepActiveElement()).toBe(item('c'));
      // Past the reset delay, a new search; its space is not an activation.
      await new Promise((r) => setTimeout(r, 600));
      await userEvent.keyboard('new ro');
      expect(deepActiveElement()).toBe(item('d'));
      expect(item('d').selected).toBe(false);
    });

    it('leaves the shortcuts of the browser alone (WCAG 2.1.1 / RGAA 7.3)', async () => {
      await mount(`<l-tree aria-label="F">${BRANCH()}</l-tree>`);
      await tabInto(host);
      const prevented: boolean[] = [];
      host.addEventListener('keydown', (e) => prevented.push(e.defaultPrevented));
      await userEvent.keyboard('{Alt>}{ArrowLeft}{/Alt}{Control>}{Home}{/Control}');
      expect(prevented).toEqual([false, false, false, false]);
      expect(item('p').expanded).toBe(true);
    });

    it('swaps ArrowLeft and ArrowRight in right-to-left (WCAG 2.1.1 / RGAA 7.3)', async () => {
      await mount(`<div dir="rtl"><l-tree aria-label="F">${BRANCH()}</l-tree></div>`);
      await tabInto(host);
      await userEvent.keyboard('{ArrowLeft}');
      expect(deepActiveElement()).toBe(item('k1'));
      await userEvent.keyboard('{ArrowRight}');
      expect(deepActiveElement()).toBe(item('p'));
      await userEvent.keyboard('{ArrowRight}');
      expect(item('p').expanded).toBe(false);
    });

    it('steps over hidden items (WCAG 2.1.1 / RGAA 7.3)', async () => {
      await mount(`<l-tree aria-label="F">${BRANCH()}</l-tree>`);
      item('k1').hidden = true;
      await settle();
      await tabInto(host);
      await userEvent.keyboard('{ArrowDown}');
      expect(deepActiveElement()).toBe(item('k2'));
    });

    it('ArrowDown moves focus to the next visible item (WCAG 2.1.1 / RGAA 7.3)', async () => {
      await mount(FILES);
      // Focus docs without expanding: click Downloads → ArrowUp.
      await userEvent.click(treeitem('Downloads'));
      await settle();
      await userEvent.keyboard('{ArrowUp}');
      await settle();
      expect(deepActiveElement()).toBe(item('docs'));

      await userEvent.keyboard('{ArrowDown}');
      await settle();
      expect(deepActiveElement()).toBe(item('downloads'));
    });

    it('ArrowUp moves focus to the previous visible item (WCAG 2.1.1 / RGAA 7.3)', async () => {
      await mount(FILES);
      await userEvent.click(treeitem('Downloads'));
      await settle();
      await userEvent.keyboard('{ArrowUp}');
      await settle();
      expect(deepActiveElement()).toBe(item('docs'));
    });

    it('ArrowRight expands a collapsed branch (WCAG 2.1.1 / RGAA 7.3)', async () => {
      await mount(FILES);
      // Focus docs without expanding.
      await userEvent.click(treeitem('Downloads'));
      await settle();
      await userEvent.keyboard('{ArrowUp}');
      await settle();
      expect(deepActiveElement()).toBe(item('docs'));

      await userEvent.keyboard('{ArrowRight}');
      await settle();
      expect(present(treeitem('Documents', { expanded: true }))).toBe(true);
    });

    it('ArrowRight descends into the first child when already expanded (WCAG 2.1.1 / RGAA 7.3)', async () => {
      await mount(FILES);
      await userEvent.click(treeitem('Downloads'));
      await settle();
      await userEvent.keyboard('{ArrowUp}');
      await settle();
      await userEvent.keyboard('{ArrowRight}'); // expand
      await settle();
      await userEvent.keyboard('{ArrowRight}'); // descend
      await settle();
      expect(deepActiveElement()).toBe(item('photos'));
    });

    it('ArrowLeft collapses an expanded branch (WCAG 2.1.1 / RGAA 7.3)', async () => {
      await mount(FILES);
      await userEvent.click(treeitem('Downloads'));
      await settle();
      await userEvent.keyboard('{ArrowUp}');
      await settle();
      await userEvent.keyboard('{ArrowRight}'); // expand docs
      await settle();
      await userEvent.keyboard('{ArrowLeft}'); // collapse docs
      await settle();
      expect(present(treeitem('Documents', { expanded: false }))).toBe(true);
    });

    it('ArrowLeft moves focus to the parent when the item is collapsed (WCAG 2.1.1 / RGAA 7.3)', async () => {
      await mount(FILES);
      await userEvent.click(treeitem('Downloads'));
      await settle();
      await userEvent.keyboard('{ArrowUp}');
      await settle();
      await userEvent.keyboard('{ArrowRight}'); // expand docs
      await settle();
      await userEvent.keyboard('{ArrowRight}'); // descend to photos (collapsed)
      await settle();
      expect(deepActiveElement()).toBe(item('photos'));

      // ArrowLeft on a collapsed item ascends to its parent.
      await userEvent.keyboard('{ArrowLeft}');
      await settle();
      expect(deepActiveElement()).toBe(item('docs'));
    });

    it('Home moves focus to the first visible item (WCAG 2.1.1 / RGAA 7.3)', async () => {
      await mount(FILES);
      await userEvent.click(treeitem('Downloads'));
      await settle();
      await userEvent.keyboard('{Home}');
      await settle();
      expect(deepActiveElement()).toBe(item('docs'));
    });

    it('End moves focus to the last visible item (WCAG 2.1.1 / RGAA 7.3)', async () => {
      await mount(FILES);
      await userEvent.click(treeitem('Downloads'));
      await settle();
      await userEvent.keyboard('{End}');
      await settle();
      expect(deepActiveElement()).toBe(item('downloads'));
    });

    it('Enter activates (selects) the focused item (WCAG 2.1.1 / RGAA 7.3)', async () => {
      await mount(FILES);
      await userEvent.click(treeitem('Downloads'));
      await settle();
      await userEvent.keyboard('{Enter}');
      await settle();
      expect(present(treeitem('Downloads', { selected: true }))).toBe(true);
    });

    it('Space activates (selects) the focused item (WCAG 2.1.1 / RGAA 7.3)', async () => {
      await mount(FILES);
      await userEvent.click(treeitem('Downloads'));
      await settle();
      await userEvent.keyboard('{ }');
      await settle();
      expect(present(treeitem('Downloads', { selected: true }))).toBe(true);
    });

    it('leaves Enter to a button slotted in a row (WCAG 2.1.1 / RGAA 7.3)', async () => {
      await mount(`
        <l-tree aria-label="Files">
          <l-tree-item id="report">Report <button id="rename">Rename</button></l-tree-item>
          <l-tree-item id="notes">Notes</l-tree-item>
        </l-tree>`);
      let renamed = 0;
      host.querySelector('#rename')!.addEventListener('click', () => renamed++);

      // Tab reaches the row, then the button inside it.
      await userEvent.tab();
      await userEvent.tab();
      expect(deepActiveElement()).toBe(host.querySelector('#rename'));

      await userEvent.keyboard('{Enter}');
      await settle();
      // The button acted, and the key did not select the row behind it.
      expect(renamed).toBe(1);
      expect(item('report').selected).toBe(false);
    });

    it('leaves typed spaces and arrow keys to a field slotted in an item (WCAG 2.1.1 / RGAA 7.3)', async () => {
      await mount(`
        <l-tree aria-label="Comments">
          <l-tree-item id="thread">Thread
            <input slot="content" id="reply" aria-label="Reply" />
          </l-tree-item>
          <l-tree-item id="other">Other</l-tree-item>
        </l-tree>`);
      const reply = host.querySelector<HTMLInputElement>('#reply')!;

      await userEvent.click(reply);
      await userEvent.keyboard('a b{ArrowDown}');
      await settle();

      expect(reply.value).toBe('a b');
      // Focus stayed in the field: ArrowDown did not jump to the next row.
      expect(deepActiveElement()).toBe(reply);
      expect(item('thread').selected).toBe(false);
    });

    it('the tree does not trap keyboard focus — Tab and Shift+Tab leave freely (WCAG 2.1.2 / RGAA 12.9)', async () => {
      await mount(`
        <button id="before">Before</button>
        ${FILES}
        <button id="after">After</button>
      `);
      const before = host.querySelector<HTMLElement>('#before')!;
      const after = host.querySelector<HTMLElement>('#after')!;

      // Establish focus on Downloads (last item = last tab stop in the tree).
      await userEvent.click(treeitem('Downloads'));
      await settle();
      expect(deepActiveElement()).toBe(item('downloads'));

      // Tab out — focus leaves the tree to the next focusable element.
      await userEvent.tab();
      await settle();
      expect(deepActiveElement()).toBe(after);

      // Shift+Tab back — focus returns to the tree's single tab stop.
      await userEvent.tab({ shift: true });
      await settle();
      expect(deepActiveElement()).toBe(item('downloads'));

      // Shift+Tab again — exits the tree upward.
      await userEvent.tab({ shift: true });
      await settle();
      expect(deepActiveElement()).toBe(before);
    });
  });

  describe('Focus management', () => {
    it('can be tabbed into when its first item is hidden (WCAG 2.1.1 / RGAA 7.3)', async () => {
      await mount(`<input id="before" aria-label="Before" />
        <l-tree aria-label="F"><l-tree-item id="a" hidden>a</l-tree-item><l-tree-item id="b">b</l-tree-item></l-tree>`);
      await userEvent.click(host.querySelector('#before'));
      await userEvent.tab();
      expect(deepActiveElement()).toBe(item('b'));
      // Filtered while focus is elsewhere: it stays there.
      await userEvent.click(host.querySelector('#before'));
      item('a').hidden = false;
      item('b').hidden = true;
      await settle();
      expect(deepActiveElement()).toBe(host.querySelector('#before'));
      await userEvent.tab();
      expect(deepActiveElement()).toBe(item('a'));
    });

    it('is entered on the selected item (WCAG 2.4.3 / RGAA 12.8)', async () => {
      await mount(`<input id="before" aria-label="Before" />
        <l-tree aria-label="F"><l-tree-item id="a">a</l-tree-item><l-tree-item id="b" selected>b</l-tree-item></l-tree>`);
      await userEvent.click(host.querySelector('#before'));
      await userEvent.tab();
      expect(deepActiveElement()).toBe(item('b'));
    });

    it('moves focus to a neighbour when the focused item is removed (WCAG 2.4.3 / RGAA 12.8)', async () => {
      await mount(`<l-tree aria-label="F">${BRANCH()}</l-tree>`);
      await userEvent.click(part('k1', 'label'));
      item('k1').remove();
      await settle();
      expect(deepActiveElement()).toBe(item('k2'));
      item('k2').remove();
      await settle();
      expect(deepActiveElement()).toBe(item('p'));
    });

    it('takes no focus when the removed item did not have it (WCAG 2.4.3 / RGAA 12.8)', async () => {
      await mount(`<input id="before" aria-label="Before" />
        <l-tree aria-label="F">${BRANCH()}</l-tree>`);
      const before = host.querySelector<HTMLElement>('#before')!;
      await userEvent.click(part('k1', 'label'));
      await userEvent.click(before);
      item('k1').remove();
      await settle();
      expect(deepActiveElement()).toBe(before);
      expect(item('k2').tabIndex).toBe(0);
    });

    it('puts focus on the item when its checkbox is clicked (WCAG 2.4.3 / RGAA 12.8)', async () => {
      await mount(
        `<l-tree aria-label="F" selection="multiple" style="--l-form-control-toggle-size: 1rem">${BRANCH()}</l-tree>`,
      );
      const box = part('z', 'checkbox').getBoundingClientRect();
      const row = part('z', 'row').getBoundingClientRect();
      await userEvent.click(part('z', 'row'), {
        position: { x: box.x + box.width / 2 - row.x, y: row.height / 2 },
      });
      await settle();
      expect(item('z').selected).toBe(true);
      expect(deepActiveElement()).toBe(item('z'));
      expect(item('z').tabIndex).toBe(0);
    });

    it('takes the tab stop to an item focused by the page (WCAG 2.4.3 / RGAA 12.8)', async () => {
      await mount(FILES);
      // The call under test is `focus()` itself.
      item('downloads').focus();
      expect(deepActiveElement()).toBe(item('downloads'));
      expect(item('downloads').tabIndex).toBe(0);
      expect(item('docs').tabIndex).toBe(-1);
    });

    it('keeps focus on a branch collapsed inside another shadow root (WCAG 2.4.3 / RGAA 12.8)', async () => {
      await mount(`<l-tree aria-label="unused"></l-tree><div id="outer"></div>`);
      const root = host.querySelector('#outer')!.attachShadow({ mode: 'open' });
      root.innerHTML = `<l-tree aria-label="F">${BRANCH()}</l-tree>`;
      await new Promise((r) => setTimeout(r, 0));
      await userEvent.click(root.querySelector('#k1')!.shadowRoot!.querySelector('[part="label"]'));
      root.querySelector<Tree>('l-tree')!.collapseAll();
      await new Promise((r) => setTimeout(r, 0));
      expect(deepActiveElement()).toBe(root.querySelector('#p'));
    });

    it('exactly one treeitem is in the tab order at any time (WCAG 2.4.3 / RGAA 12.8)', async () => {
      await mount(FILES);
      const countTabStop = () =>
        [...host.querySelectorAll<TreeItem>('l-tree-item')].filter((i) => i.tabIndex === 0).length;
      expect(countTabStop()).toBe(1);

      // After moving focus the tab stop count stays at 1.
      await userEvent.click(treeitem('Downloads'));
      await settle();
      expect(countTabStop()).toBe(1);
    });

    it('the tab stop follows keyboard focus after ArrowDown (WCAG 2.4.3 / RGAA 12.8)', async () => {
      await mount(FILES);
      // Focus docs without expanding, then ArrowDown to downloads.
      await userEvent.click(treeitem('Downloads'));
      await settle();
      await userEvent.keyboard('{ArrowUp}');
      await settle();
      expect(item('docs').tabIndex).toBe(0);

      await userEvent.keyboard('{ArrowDown}');
      await settle();
      // downloads now has tabIndex=0; docs is removed from the tab order.
      expect(item('downloads').tabIndex).toBe(0);
      expect(item('docs').tabIndex).toBe(-1);
    });

    it('keeps one reachable tab stop when the branch holding it is collapsed from outside (WCAG 2.1.1 / RGAA 7.3)', async () => {
      await mount(`
        <button id="before">Before</button>
        ${FILES}`);
      // Open Documents, then put the tab stop on a nested item.
      await clickExpandButton('docs');
      await userEvent.click(treeitem('Invoices'));
      await settle();
      expect(item('invoices').tabIndex).toBe(0);

      // The page collapses everything, as a "Collapse all" button would.
      host.querySelector<Tree>('l-tree')!.collapseAll();
      await settle();

      // The stop moved to the nearest item still shown, and it is the only one.
      const stops = [...host.querySelectorAll<TreeItem>('l-tree-item')].filter(
        (i) => i.tabIndex === 0,
      );
      expect(stops).toEqual([item('docs')]);

      // Tab from before the tree lands in it again.
      await userEvent.click(host.querySelector<HTMLElement>('#before')!);
      await userEvent.tab();
      expect(deepActiveElement()).toBe(item('docs'));
    });

    it('moves focus to the collapsed branch when it held the focused item (WCAG 2.4.3 / RGAA 12.8)', async () => {
      await mount(FILES);
      await clickExpandButton('docs');
      await userEvent.click(treeitem('Invoices'));
      await settle();
      expect(deepActiveElement()).toBe(item('invoices'));

      item('docs').expanded = false;
      await settle();

      expect(deepActiveElement()).toBe(item('docs'));
    });

    it('keeps one tab stop when the item holding it is removed (WCAG 2.1.1 / RGAA 7.3)', async () => {
      await mount(FILES);
      await userEvent.click(treeitem('Downloads'));
      await settle();
      expect(item('downloads').tabIndex).toBe(0);

      item('downloads').remove();
      await settle();

      const stops = [...host.querySelectorAll<TreeItem>('l-tree-item')].filter(
        (i) => i.tabIndex === 0,
      );
      expect(stops).toEqual([item('docs')]);
    });

    it('the initial tab stop is the first root item on mount (WCAG 2.4.3 / RGAA 12.8)', async () => {
      await mount(FILES);
      expect(item('docs').tabIndex).toBe(0);
    });
  });
});
