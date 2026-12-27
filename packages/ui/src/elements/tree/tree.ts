import { html, unsafeCSS, type PropertyValues } from 'lit';
import { property } from 'lit/decorators.js';
import { LuxenElement } from '../../shared/luxen-element.js';
import { tagName } from '../../registry.js';
import type { TreeItem, TreeItemSelectionState } from '../tree-item/tree-item.js';
import hostStyles from '../../shared/styles/host.styles.js';
import rawStyles from './tree.shadow.css?inline';
import { SelectionChangeEvent } from './events.js';
export { SelectionChangeEvent } from './events.js';

const styles = unsafeCSS(rawStyles);

/**
 * Controls and overlays a consumer may put in a row. A click on one of them is
 * theirs: it must not also select or toggle the row.
 */
const INTERACTIVE = [
  'a, button, input, select, textarea, label, summary, [popover]',
  '[contenteditable]:not([contenteditable="false"])',
  ...[
    'button',
    'checkbox',
    'combobox',
    'dialog',
    'link',
    'listbox',
    'menu',
    'menuitem',
    'menuitemcheckbox',
    'menuitemradio',
    'option',
    'radio',
    'searchbox',
    'slider',
    'spinbutton',
    'switch',
    'tab',
    'textbox',
  ].map((role) => `[role="${role}"]`),
].join(', ');

/** `selected` as a boolean: typed so, but a framework binding can write `undefined` or `null`. */
// oxlint-disable-next-line typescript/no-unnecessary-type-conversion -- see above.
const isSelected = (item: TreeItem) => Boolean(item.selected);

/** Time after which a typed letter starts a new search. */
const TYPEAHEAD_RESET_MS = 500;

export type TreeSelection = 'single' | 'multiple' | 'leaf' | 'none';

/**
 * @summary Shows nested items, such as folders and files, to expand and select.
 *
 * A hierarchical tree view composed of `<l-tree-item>` children.
 *
 * The host carries `role="tree"`, so give it an accessible name with
 * `aria-label` or `aria-labelledby` (e.g. `<l-tree aria-label="Files">`).
 *
 * @slot - One or more `l-tree-item` elements.
 *
 * @csspart tree - The root tree container.
 *
 * @cssproperty --indent-size - Horizontal indent per depth level. Default `1rem`.
 * @cssproperty --indent-guide-thickness - Thickness of the vertical guide line between a parent and its children. Default `1px`. Set to `0` to hide guides.
 * @cssproperty --indent-guide-style - Line style of the guide (`solid`, `dashed`, `dotted`, `double`…). Default `solid`.
 * @cssproperty --indent-guide-color - Color of the guide line.
 * @cssproperty --row-height - Minimum row height. Default `1.75rem`.
 * @cssproperty --row-padding-inline - Inner inline padding of the row; also drives the content slot left indent and the indent guide column. Default `0.25rem`.
 * @cssproperty --caret-size - Size of the expand/collapse chevron box. Default `1.125rem`.
 * @cssproperty --item-gap - Horizontal gap between chevron, prefix, label and suffix on the row; also drives the content slot left indent. Default `0.375rem`.
 *
 * @event selection-change - Fired when the user changes the selected items, not when the page writes `selected`. Not cancelable. Properties: `selection: TreeItem[]`.
 *
 * @customElement l-tree
 */
export class Tree extends LuxenElement {
  static override styles = [hostStyles, styles];

  private _internals = this.attachInternals();
  private _mutationObserver?: MutationObserver;
  /** The one item in the tab order. */
  private _tabStop: TreeItem | null = null;
  /** The item that holds the focus, itself or through a control inside it. */
  private _focusedItem: TreeItem | null = null;
  /** Whether focus has been in the tree: the tab stop then stays where it was left. */
  private _visited = false;
  /** Each item's `selected` as the tree last saw it, to tell a write from the page. */
  private _knownSelected = new WeakMap<TreeItem, boolean>();
  /** Items that had children at the last sync. */
  private _knownBranches = new WeakSet<TreeItem>();
  private _typeahead = '';
  private _typeaheadTimer?: ReturnType<typeof setTimeout>;

  /**
   * Selection behaviour:
   * - `single` (default): at most one item selected, exposed as `aria-selected`.
   * - `multiple`: any number of items selected, each with a checkbox, exposed as `aria-checked`.
   * - `leaf`: only leaf items can be selected (single). Branches just toggle.
   * - `none`: purely navigable, no selection state.
   */
  @property({ reflect: true })
  accessor selection: TreeSelection = 'single';

  /**
   * When set with `selection="multiple"`, parent and children selection are decoupled:
   * toggling a parent does NOT toggle its descendants and vice versa.
   * Without it, selection cascades both ways and branches may become indeterminate.
   *
   * In independent mode the tree never writes `indeterminate`: the consumer owns
   * it (e.g. to show a partial state computed from rows not in the DOM). On
   * leaving the cascade, the tree clears only the flags its cascade wrote.
   */
  @property({ type: Boolean, reflect: true })
  accessor independent = false;

  override connectedCallback() {
    super.connectedCallback();
    this._internals.role = 'tree';
    // Mirror the role to a DOM attribute too. The ElementInternals role alone is
    // not `[role]`-selectable (CSS, querySelector, Cypress/Playwright CSS), which
    // silently breaks consumers migrating from libraries that expose an attribute
    // role. Respect an author-provided role if one is already set.
    if (!this.hasAttribute('role')) this.setAttribute('role', 'tree');
    this._mutationObserver = new MutationObserver((records) => {
      const relevant = records.filter((record) => this._concernsItems(record));
      if (relevant.length > 0) this._syncAll(relevant);
    });
    this._mutationObserver.observe(this, {
      childList: true,
      subtree: true,
      attributeFilter: ['hidden', 'selected', 'disabled', 'lazy'],
    });
    // A branch can be collapsed from outside (`collapseAll()`, a write to
    // `expanded`), which no key or click handler here sees.
    this.addEventListener('collapse', this._onItemCollapse);

    // Defer sync to let light DOM upgrade.
    queueMicrotask(() => this._syncAll());
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this._mutationObserver?.disconnect();
    this.removeEventListener('collapse', this._onItemCollapse);
    clearTimeout(this._typeaheadTimer);
    this._typeahead = '';
    this._focusedItem = null;
  }

  override updated(changed: PropertyValues<this>) {
    if (changed.has('selection')) {
      // Mirror to ElementInternals (a11y tree) and a content attribute, so
      // `[aria-multiselectable]` selectors keep matching — see tree-item `_aria`.
      const multiselectable = this.selection === 'multiple' ? 'true' : 'false';
      this._internals.ariaMultiSelectable = multiselectable;
      this.setAttribute('aria-multiselectable', multiselectable);
    }
    if (changed.has('selection') || changed.has('independent')) {
      this._syncAll();
    }
  }

  // --- Public API ---

  /** Returns all items in document (flat) order, including nested ones. */
  getAllItems({ includeDisabled = true } = {}): TreeItem[] {
    const tag = tagName('tree-item');
    return Array.from(this.querySelectorAll<TreeItem>(tag)).filter(
      (item) => includeDisabled || !item.disabled,
    );
  }

  /** Returns currently selected items. */
  getSelection(): TreeItem[] {
    return this.getAllItems().filter((i) => i.selected);
  }

  /** Expands every item that has children. */
  expandAll() {
    for (const item of this.getAllItems()) {
      if (!item.isLeaf()) item.expanded = true;
    }
  }

  /** Collapses every item. */
  collapseAll() {
    for (const item of this.getAllItems()) {
      item.expanded = false;
    }
  }

  // --- Sync / ARIA / depth / checkbox visibility ---

  /** Whether a mutation touches an item, rather than the content of a row. */
  private _concernsItems(record: MutationRecord): boolean {
    if (record.type === 'attributes') return this._isItem(record.target);
    return [...record.addedNodes, ...record.removedNodes].some((node) => this._isItem(node));
  }

  private _syncAll(records: MutationRecord[] = []) {
    // `_syncAll()` may run from `updated()` before `<l-tree-item>` is registered
    // (e.g. when the tree module is imported before tree-item, or in async chunks).
    // Force-upgrade any pending custom elements in our subtree, then bail and retry
    // once the registration completes if any item is still un-upgraded.
    customElements.upgrade(this);
    const itemTag = tagName('tree-item');
    const roots = this._rootItems();
    if (roots.some((r) => typeof r.getChildItems !== 'function')) {
      void customElements.whenDefined(itemTag).then(() => this._syncAll());
      return;
    }

    // An item moved here from inside a branch still carries the slot its parent
    // gave it, which this tree does not have: it would not render.
    for (const root of roots) if (root.slot === 'children') root.removeAttribute('slot');

    this._syncLevel(roots, 0);
    this._syncSelection();
    this._syncTabStop(records);
  }

  /**
   * Sync depth, checkbox visibility and ARIA position for a sibling group, then
   * recurse. `aria-level`/`aria-setsize`/`aria-posinset` let screen readers
   * announce "level N, M of K" — valuable here because `lazy` items mean the
   * full set isn't always in the DOM (see WAI-ARIA Tree View pattern). `hidden`
   * items (a search filter) are not counted.
   */
  private _syncLevel(items: TreeItem[], depth: number) {
    const count = items.filter((item) => !item.hidden).length;
    let index = 0;
    for (const item of items) {
      item._syncFromTree({
        depth,
        selectionState: this._selectionStateOf(item),
        position: item.hidden ? null : { index: ++index, count },
      });
      // One moved from another tree may bring its tab stop along.
      if (item !== this._tabStop && item.tabIndex !== -1) item.tabIndex = -1;
      this._syncLevel(item.getChildItems(), depth + 1);
    }
  }

  private _selectionStateOf(item: TreeItem): TreeItemSelectionState {
    switch (this.selection) {
      case 'multiple':
        return 'checked';
      case 'none':
        return null;
      case 'leaf':
        return item.isLeaf() ? 'selected' : null;
      default:
        return 'selected';
    }
  }

  private _isItem(node: unknown): node is TreeItem {
    return node instanceof Element && node.localName === tagName('tree-item');
  }

  private _rootItems(): TreeItem[] {
    return Array.from(this.children).filter((el): el is TreeItem => this._isItem(el));
  }

  /** The item an item is nested in, or `null` at the root. */
  private _parentItem(item: TreeItem): TreeItem | null {
    return this._isItem(item.parentElement) ? item.parentElement : null;
  }

  // --- Tab stop and focus ---

  /** Whether an item is on screen: in this tree, not `hidden`, every ancestor open. */
  private _isShown(item: TreeItem): boolean {
    if (!this.contains(item)) return false;
    for (let i: TreeItem | null = item; i; i = this._parentItem(i)) {
      if (i.hidden || (i !== item && !i.expanded)) return false;
    }
    return true;
  }

  /**
   * Keep exactly one item in the tab order, and keep it on an item that is
   * shown. A stop left on an item inside a collapsed branch is unreachable, and
   * with every other item at `-1` the whole tree would drop out of the tab
   * sequence (WCAG 2.1.1).
   */
  private _syncTabStop(records: MutationRecord[] = []) {
    const stop = this._tabStop;
    const stopShown = stop !== null && this._isShown(stop);
    // Read before the tab stop moves: focus sitting in a branch that just
    // collapsed, or on an item that was just removed, follows the stop, instead
    // of being dropped on the page (WCAG 2.4.3).
    const focusLost = this._isFocusLost();

    let target = stopShown ? stop : null;
    if (stop && !stopShown) target = this._nearestShown(stop, records);
    // Until focus has been in the tree, Tab lands on the selected item, else on
    // the first one (APG tree view).
    if (!target || !this._visited) {
      const visible = this._visibleItems();
      target = visible.find((i) => i.selected) ?? visible[0] ?? null;
    }

    this._setTabStop(target);
    if (focusLost) {
      this._focusedItem = null;
      target?.focus();
    }
  }

  private _setTabStop(item: TreeItem | null) {
    if (this._tabStop && this._tabStop !== item) this._tabStop.tabIndex = -1;
    this._tabStop = item;
    if (item && item.tabIndex !== 0) item.tabIndex = 0;
  }

  /** Whether the item that had the focus is gone or no longer shown, and nothing else took it. */
  private _isFocusLost(): boolean {
    const item = this._focusedItem;
    if (!item || this._isShown(item)) return false;
    // Moved elsewhere in the page: not ours to refocus.
    if (item.isConnected && !this.contains(item)) return false;
    const { activeElement } = this.getRootNode() as Document | ShadowRoot;
    if (activeElement && this.contains(activeElement)) return true;
    return document.activeElement === null || document.activeElement === document.body;
  }

  /**
   * The shown item closest to one that no longer is: the next sibling, else the
   * previous one, else the parent, and so on upward. For a removed item, the
   * mutation record tells where it was.
   */
  private _nearestShown(item: TreeItem, records: MutationRecord[]): TreeItem | null {
    let next: Node | null = item.nextSibling;
    let previous: Node | null = item.previousSibling;
    let parent: Node | null = item.parentNode;
    if (!this.contains(item)) {
      const removal = records.find((r) => [...r.removedNodes].some((n) => n.contains(item)));
      if (!removal) return null;
      ({ nextSibling: next, previousSibling: previous, target: parent } = removal);
    }
    while (this.contains(parent)) {
      for (let n = next; n; n = n.nextSibling) if (this._isItem(n) && this._isShown(n)) return n;
      for (let n = previous; n; n = n.previousSibling) {
        if (this._isItem(n) && this._isShown(n)) return n;
      }
      if (!this._isItem(parent)) return null;
      if (this._isShown(parent)) return parent;
      ({ nextSibling: next, previousSibling: previous, parentNode: parent } = parent);
    }
    return null;
  }

  /** Items currently shown, in order: not `hidden`, parent chain all expanded. */
  private _visibleItems(): TreeItem[] {
    const out: TreeItem[] = [];
    const walk = (items: TreeItem[]) => {
      for (const i of items) {
        if (i.hidden) continue;
        out.push(i);
        if (i.expanded) walk(i.getChildItems());
      }
    };
    walk(this._rootItems());
    return out;
  }

  // --- Selection handling ---

  private _onItemCollapse = () => this._syncTabStop();

  /** What `Enter`, `Space` and a click on the row do. */
  private _activate(item: TreeItem) {
    if (item.disabled) return;

    switch (this.selection) {
      case 'single':
        this._setSingleSelection(item);
        // Activating a branch also toggles it, so keyboard users expand lazy
        // branches (and trigger their fetch) too.
        item.toggle();
        break;
      case 'leaf':
        if (item.isLeaf()) this._setSingleSelection(item);
        else item.toggle();
        break;
      case 'multiple':
        this._selectItem(item, !item.selected);
        break;
      case 'none':
        item.toggle();
        break;
    }
  }

  /** Every `selected` the tree writes goes through here, so it can tell the page's own writes. */
  private _setSelected(item: TreeItem, value: boolean) {
    item.selected = value;
    this._knownSelected.set(item, value);
  }

  private _setSingleSelection(item: TreeItem) {
    const selection = this.getSelection();
    if (selection.length === 1 && selection[0] === item) return;
    for (const i of selection) if (i !== item) this._setSelected(i, false);
    this._setSelected(item, true);
    this._emitSelectionChange();
  }

  private _selectItem(item: TreeItem, value: boolean) {
    this._setSelected(item, value);
    if (this._cascades) this._setSubtreeSelection(item, value);
    this._updateBranchStates();
    this._emitSelectionChange();
  }

  private _setSubtreeSelection(item: TreeItem, value: boolean) {
    for (const child of item.getChildItems({ includeDisabled: false })) {
      this._setSelected(child, value);
      this._setSubtreeSelection(child, value);
    }
  }

  /**
   * Bring the items in line with the selection mode after something other than
   * the user changed them: markup, a write to `selected`, items added or
   * removed, another mode. Never fires `selection-change`.
   */
  private _syncSelection() {
    const items = this.getAllItems();
    // Read first: applying one write below may overwrite another.
    const isNew = new Set(items.filter((i) => !this._knownSelected.has(i)));
    const written = new Map(
      items
        .filter((i) => isSelected(i) !== (this._knownSelected.get(i) ?? false))
        .map((i) => [i, isSelected(i)]),
    );

    if (this.selection === 'multiple') {
      if (this._cascades) this._cascadeWrites(items, isNew, written);
    } else {
      // At most one: the last one written, else the first one left by another mode.
      const candidates = items.filter((i) => i.selected && this._selectionStateOf(i) !== null);
      const kept = [...candidates].reverse().find((i) => written.has(i)) ?? candidates[0];
      for (const i of items) if (i.selected && i !== kept) this._setSelected(i, false);
    }

    this._updateBranchStates();
    for (const i of items) {
      this._knownSelected.set(i, isSelected(i));
      if (i.getChildItems().length > 0) this._knownBranches.add(i);
      else this._knownBranches.delete(i);
    }
  }

  /** Pass down what the page wrote on a branch, in document order: a child's own write wins. */
  private _cascadeWrites(items: TreeItem[], isNew: Set<TreeItem>, written: Map<TreeItem, boolean>) {
    for (const item of items) {
      const value = written.get(item);
      if (value !== undefined && !isNew.has(item)) {
        this._setSelected(item, value);
        if (!item.disabled) this._setSubtreeSelection(item, value);
        continue;
      }
      // An item that arrives in a selected branch takes its selection when the
      // branch comes with it (markup) or was waiting for its children (`lazy`).
      const parent = this._parentItem(item);
      if (!isNew.has(item) || item.disabled || !parent?.selected || parent.disabled) continue;
      const waiting = parent.lazy || parent.loading || !this._knownBranches.has(parent);
      if (isNew.has(parent) || waiting) this._setSelected(item, true);
    }
  }

  /** Whether selection cascades between parents and children. */
  private get _cascades(): boolean {
    return this.selection === 'multiple' && !this.independent;
  }

  /** Propagate child state UP to parents (indeterminate / auto-checked). */
  private _updateBranchStates() {
    if (!this._cascades) {
      // Outside the cascade the tree does not own `indeterminate` (the consumer
      // drives it in independent mode): only clear the flags the cascade wrote,
      // so a value the consumer set — even in the same tick as the mode switch —
      // survives.
      for (const i of this.getAllItems()) {
        if (i._cascadeIndeterminate) i._setCascadeIndeterminate(false);
      }
      return;
    }

    const recompute = (item: TreeItem): { all: boolean; any: boolean } => {
      // Every child is visited, but a disabled one does not count.
      const states = item
        .getChildItems()
        .map((child) => ({ child, state: recompute(child) }))
        .filter(({ child }) => !child.disabled)
        .map(({ state }) => state);

      // A leaf, or a branch with only disabled children, has no partial state:
      // drop any flag the consumer left from independent mode. A disabled branch
      // keeps its own selection, whatever its children do.
      if (states.length === 0 || item.disabled) {
        item._setCascadeIndeterminate(false);
        return { all: item.selected, any: item.selected };
      }

      const all = states.every((state) => state.all);
      const any = states.some((state) => state.any);
      this._setSelected(item, all);
      item._setCascadeIndeterminate(!all && any);
      return { all, any };
    };

    for (const root of this._rootItems()) recompute(root);
  }

  private _emitSelectionChange() {
    this.dispatchEvent(new SelectionChangeEvent(this.getSelection()));
  }

  // --- Keyboard / focus ---

  private _onClick = (event: MouseEvent) => {
    const path = event.composedPath();
    const item = path.find((node): node is TreeItem => this._isItem(node));
    if (!item) return;

    // Only the row acts: a click in the `content` slot (selecting some text, say)
    // is not one on the item.
    const part = (name: string) => item.shadowRoot!.querySelector(`[part="${name}"]`)!;
    const row = path.indexOf(part('row'));
    if (row === -1) return;
    const inRow = path.slice(0, row);
    if (inRow.some((node) => node instanceof Element && node.matches(INTERACTIVE))) return;

    item.focus();
    // The chevron opens a disabled branch too, as the arrow keys do.
    if (inRow.includes(part('expand-button'))) item.toggle();
    else this._activate(item);
  };

  private _onFocusIn = (event: FocusEvent) => {
    if (!(event.target instanceof Element)) return;
    const item = event.target.closest<TreeItem>(tagName('tree-item'));
    if (!item) return;
    this._visited = true;
    this._focusedItem = item;
    this._setTabStop(item);
  };

  private _onFocusOut = () => {
    // Some engines fire `focusout` while the focused item is being removed. Wait
    // for the removal to finish, to keep track of an item that lost its focus
    // that way (see `_isFocusLost`).
    const item = this._focusedItem;
    queueMicrotask(() => {
      if (item !== this._focusedItem || !item?.isConnected) return;
      if (!item.matches(':focus-within')) this._focusedItem = null;
    });
  };

  private _onKeyDown = (event: KeyboardEvent) => {
    // Only a key pressed on an item itself drives the tree. A button, a link or
    // a field slotted in an item keeps its own keys: handling them here would
    // cancel `Enter` on the button and swallow spaces typed in the field
    // (WCAG 2.1.1).
    const current = event.target;
    if (!this._isItem(current)) return;
    // A shortcut of the browser or of the page, such as Alt+ArrowLeft (back).
    if (event.ctrlKey || event.altKey || event.metaKey || event.isComposing) return;
    if (this._handleTypeahead(event, current)) return;

    const visible = this._visibleItems();
    const index = visible.indexOf(current);

    // In right-to-left, the chevron points left and children open leftward.
    let key = event.key;
    if (this.matches(':dir(rtl)')) {
      if (key === 'ArrowLeft') key = 'ArrowRight';
      else if (key === 'ArrowRight') key = 'ArrowLeft';
    }

    switch (key) {
      case 'ArrowDown': {
        event.preventDefault();
        const next = visible[Math.min(index + 1, visible.length - 1)];
        next?.focus();
        break;
      }
      case 'ArrowUp': {
        event.preventDefault();
        const prev = visible[Math.max(index - 1, 0)];
        prev?.focus();
        break;
      }
      case 'ArrowRight': {
        event.preventDefault();
        if (!current.isLeaf() && !current.expanded) {
          current.expanded = true;
        } else if (current.expanded) {
          current
            .getChildItems()
            .find((child) => !child.hidden)
            ?.focus();
        }
        break;
      }
      case 'ArrowLeft': {
        event.preventDefault();
        if (current.expanded && !current.isLeaf()) {
          current.expanded = false;
        } else {
          this._parentItem(current)?.focus();
        }
        break;
      }
      case 'Home': {
        event.preventDefault();
        visible[0]?.focus();
        break;
      }
      case 'End': {
        event.preventDefault();
        const last = visible[visible.length - 1];
        last?.focus();
        break;
      }
      case 'Enter':
      case ' ': {
        event.preventDefault();
        this._activate(current);
        break;
      }
      case '*': {
        event.preventDefault();
        // Expand all siblings of the current item.
        const siblings = this._parentItem(current)?.getChildItems() ?? this._rootItems();
        for (const sib of siblings) {
          if (!sib.isLeaf()) sib.expanded = true;
        }
        break;
      }
    }
  };

  /**
   * Typing moves focus to the next shown item whose label starts with the typed
   * letters; the same letter again goes on to the next match. Returns whether
   * the key was used.
   */
  private _handleTypeahead(event: KeyboardEvent, current: TreeItem): boolean {
    const { key } = event;
    // Space only counts inside a search under way; otherwise it activates.
    if (key.length !== 1 || key === '*' || (key === ' ' && this._typeahead === '')) return false;
    event.preventDefault();

    clearTimeout(this._typeaheadTimer);
    this._typeaheadTimer = setTimeout(() => (this._typeahead = ''), TYPEAHEAD_RESET_MS);
    this._typeahead += key.toLocaleLowerCase();

    const letters = Array.from(this._typeahead);
    const repeated = letters.every((letter) => letter === letters[0]);
    const search = repeated ? letters[0] : this._typeahead;
    const visible = this._visibleItems();
    const index = visible.indexOf(current);
    // A longer search may still match the current item; a single letter moves on.
    const start = repeated ? index + 1 : index;
    [...visible.slice(start), ...visible.slice(0, start)]
      .find((item) => item.getTextLabel().toLocaleLowerCase().startsWith(search))
      ?.focus();
    return true;
  }

  override render() {
    return html`
      <div
        class="tree"
        part="tree"
        @click=${this._onClick}
        @keydown=${this._onKeyDown}
        @focusin=${this._onFocusIn}
        @focusout=${this._onFocusOut}
      >
        <slot></slot>
      </div>
    `;
  }
}
