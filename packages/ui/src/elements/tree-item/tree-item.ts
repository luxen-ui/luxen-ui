import { html, unsafeCSS, type PropertyValues } from 'lit';
import { property, state } from 'lit/decorators.js';
import { LuxenElement } from '../../shared/luxen-element.js';
import { toggleState } from '../../shared/custom-states.js';
import { cls, tagName } from '../../registry.js';
import hostStyles from '../../shared/styles/host.styles.js';
import checkboxAppearance from '../../shared/styles/checkbox-appearance.styles.js';
import rawStyles from './tree-item.shadow.css?inline';
import { ExpandEvent, CollapseEvent, LazyLoadEvent } from './events.js';
export { ExpandEvent, CollapseEvent, LazyLoadEvent } from './events.js';

const styles = unsafeCSS(rawStyles);

/**
 * Which ARIA state carries an item's selection. A checkbox tree says
 * `aria-checked`, the only one of the two with a `mixed` value; an item that
 * can't be selected (`null`) carries neither (APG tree view).
 */
export type TreeItemSelectionState = 'selected' | 'checked' | null;

/** What `<l-tree>` tells an item about its place in the tree. */
export interface TreeItemContext {
  /** 0 at the root. */
  depth: number;
  selectionState: TreeItemSelectionState;
  /** 1-based rank among the shown siblings; `null` on a `hidden` item. */
  position: { index: number; count: number } | null;
}

/**
 * @summary A single node inside `<l-tree>`.
 *
 * Nested `<l-tree-item>` children become sub-nodes.
 *
 * @slot - Label text, kept on one line and cut with an ellipsis when the row is too narrow. Put buttons and menus in `suffix`.
 * @slot prefix - Leading content before the label (e.g. icon).
 * @slot suffix - Trailing content, such as a count, a button or an `<l-dropdown>` menu.
 * @slot expand-icon - Icon shown when the item is collapsed.
 * @slot collapse-icon - Icon shown when the item is expanded.
 * @slot content - Block content that belongs to the item but not to its header row (e.g. comment body, action bar). Hidden when a branch is collapsed.
 *
 * @csspart row - The item row.
 * @csspart expand-button - The chevron toggle area.
 * @csspart checkbox - The checkbox drawn with `selection="multiple"`. It only shows the state: the row takes the click.
 * @csspart label - The label container.
 * @csspart branch - Wrapper around the content and children slots; carries the indent guide.
 * @csspart content - The content slot wrapper (block area between the row and the children).
 * @csspart children - The nested items container.
 *
 * Layout tokens (`--caret-size`, `--row-height`, `--row-padding-inline`, `--item-gap`) live on `<l-tree>` and cascade down — see its CSS custom properties.
 *
 * @cssstate has-children - The item holds nested `<l-tree-item>` elements. A `lazy` item expands before its children load, so it does not have this state until they do.
 * @cssstate checkbox - The item shows a checkbox: its `<l-tree>` has `selection="multiple"`.
 *
 * @cssstate filtered-out - The item is left out by the `query` of its `<l-tree>`, which hides it.
 *
 * @event expand - Fired when the item opens after its first render (chevron, keyboard, `toggle()`, `expandAll()`, a write to `expanded`). Not fired for the initial state, even when the item renders open, nor for a value written before that render (e.g. `expandAll()` in the same tick as inserting the markup): read `expanded` instead. Bubbles. Not cancelable.
 * @event collapse - Fired when the item closes after its first render. Not fired for the initial state: read `expanded` instead. Bubbles. Not cancelable.
 * @event lazy-load - Fired when a `lazy` item opens, including on first render for an item authored `expanded lazy`. Consumers should append children and set `lazy=false`, or it fires again on the next open. Bubbles. Not cancelable.
 *
 * @customElement l-tree-item
 */
export class TreeItem extends LuxenElement {
  static override styles = [hostStyles, checkboxAppearance, styles];

  private _internals = this.attachInternals();
  private _childObserver?: MutationObserver;
  /** Whether the first `updated()` has run; `expand`/`collapse` wait for it. */
  private _rendered = false;

  /**
   * What the item stands for in an `<l-tree-select>`: the value submitted with the form. Without
   * one, the item only opens and closes there.
   * @default ''
   * @reflect
   */
  @property()
  get value(): string {
    return this._value ?? '';
  }
  set value(value: string) {
    // oxlint-disable-next-line typescript/no-unnecessary-condition, typescript/no-unnecessary-type-conversion -- a framework binding can write a number, `undefined` or `null`.
    this._value = value == null ? null : String(value);
    // Written at once, not after a render: for a missing value, Vue writes `''` here
    // and then removes the attribute, which is what tells it from an empty one.
    if (this.getAttribute('value') === this._value) return;
    if (this._value === null) this.removeAttribute('value');
    else this.setAttribute('value', this._value);
  }
  private _value: string | null = null;

  /**
   * Whether the item has a `value`, be it empty.
   * @internal
   */
  get _hasValue(): boolean {
    return this._value !== null;
  }

  /** Whether the item is expanded. */
  @property({ type: Boolean, reflect: true })
  accessor expanded = false;

  /** Whether the item is selected. */
  @property({ type: Boolean, reflect: true })
  accessor selected = false;

  /**
   * Whether the checkbox is indeterminate (some descendants selected). Managed by
   * `<l-tree>` in cascade mode; set it yourself with `independent`.
   * @default false
   */
  @property({ type: Boolean, reflect: true })
  get indeterminate(): boolean {
    return this._indeterminate;
  }
  set indeterminate(value: boolean) {
    this._indeterminate = value;
    // Any write from outside the cascade hands the state to the consumer.
    this._cascadeIndeterminate = false;
  }
  private _indeterminate = false;

  /**
   * Whether the current `indeterminate` was written by `<l-tree>`'s cascade, so
   * the tree can clear its own flags on leaving the cascade without touching the
   * consumer's.
   * @internal
   */
  _cascadeIndeterminate = false;

  /** @internal Set by `<l-tree>`'s cascade. */
  _setCascadeIndeterminate(value: boolean) {
    this.indeterminate = value;
    this._cascadeIndeterminate = value;
  }

  /** Whether the item is disabled. */
  @property({ type: Boolean, reflect: true })
  accessor disabled = false;

  /** Marks this item as having children that will be loaded on first expand. */
  @property({ type: Boolean, reflect: true })
  accessor lazy = false;

  /** Whether the item is currently loading (shows a spinner). */
  @property({ type: Boolean, reflect: true })
  accessor loading = false;

  private _filteredOut = false;

  /**
   * Whether the tree's `query` leaves the item out. A state, not `hidden`: that
   * attribute belongs to the page.
   * @internal
   */
  get _isFilteredOut(): boolean {
    return this._filteredOut;
  }
  set _isFilteredOut(value: boolean) {
    this._filteredOut = value;
    toggleState(this._internals, 'filtered-out', value);
  }

  /**
   * Whether the tree's `query` finds the item: its label is then highlighted.
   * @internal
   */
  @state() accessor _isMatch = false;

  private _selectionState: TreeItemSelectionState = null;

  /**
   * Called by `<l-tree>` with what depends on the item's place and on the
   * selection mode.
   * @internal
   */
  _syncFromTree({ depth, selectionState, position }: TreeItemContext) {
    this.style.setProperty('--_depth', String(depth));
    toggleState(this._internals, 'checkbox', selectionState === 'checked');

    if (selectionState !== this._selectionState) {
      this._selectionState = selectionState;
      this._reflectSelection();
    }

    // Lets screen readers announce "level 2, 3 of 5" even when `lazy` children
    // keep the full set out of the DOM.
    this._aria('ariaLevel', 'aria-level', String(depth + 1));
    this._aria('ariaPosInSet', 'aria-posinset', position && String(position.index));
    this._aria('ariaSetSize', 'aria-setsize', position && String(position.count));
  }

  private _hasChildren = false;

  /** Returns the child `<l-tree-item>` elements directly under this one. */
  getChildItems({ includeDisabled = true } = {}): TreeItem[] {
    const childTag = tagName('tree-item').toUpperCase();
    return (Array.from(this.children) as TreeItem[]).filter(
      (el) => el.tagName === childTag && (includeDisabled || !el.disabled),
    );
  }

  /** Returns true if this item has no expandable children. */
  isLeaf(): boolean {
    return !this.lazy && this.getChildItems().length === 0;
  }

  /** Returns the text label of this item. */
  getTextLabel(): string {
    return this._labelNodes()
      .map((n) => n.textContent ?? '')
      .join('')
      .trim();
  }

  /**
   * The nodes of the label: what has no `slot` and is not a nested item. An item
   * just added is still in the default slot, until this one moves it. No comments:
   * frameworks leave some, and a slot is not given them.
   * @internal
   */
  _labelNodes(): Node[] {
    const slot = this.shadowRoot?.querySelector<HTMLSlotElement>('slot:not([name])');
    const nested: Node[] = this.getChildItems();
    const nodes = slot
      ? slot.assignedNodes({ flatten: true })
      : [...this.childNodes].filter((node) =>
          node instanceof Element ? !node.slot : node instanceof Text,
        );
    return nodes.filter((node) => !nested.includes(node));
  }

  override connectedCallback() {
    super.connectedCallback();
    this._internals.role = 'treeitem';
    // Mirror the role to a DOM attribute too, so `[role="treeitem"]` selectors
    // (CSS, querySelector, Cypress/Playwright CSS) keep matching — the
    // ElementInternals role alone is not attribute-selectable. ARIA states are
    // mirrored the same way in `_aria()` (aria-expanded/selected/disabled/…).
    if (!this.hasAttribute('role')) this.setAttribute('role', 'treeitem');
    // Focusable from the start, so `item.focus()` works on an item nobody has
    // reached yet; `<l-tree>` gives one item at a time `tabindex="0"`.
    if (!this.hasAttribute('tabindex')) this.tabIndex = -1;
    // The ring is drawn on the row: one on the host would go around the whole
    // subtree. Inline, because a page's own `:focus-visible` rule beats `:host`.
    this.style.outline = 'none';
    this._childObserver = new MutationObserver(() => this._syncChildren());
    this._childObserver.observe(this, { childList: true });
    this._syncChildren();
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this._childObserver?.disconnect();
  }

  override updated(changed: PropertyValues<this>) {
    // `lazy` makes a childless item a branch, so it decides `aria-expanded` too.
    if (changed.has('expanded') || changed.has('lazy')) this._reflectExpanded();

    if (changed.has('expanded')) {
      // Emit lazy-load for ANY transition to expanded (keyboard, chevron,
      // `expandAll()`…), not just `toggle()` — otherwise keyboard users expand a
      // lazy branch with no children and no fetch. Fires while still `lazy`; the
      // consumer appends children and clears `lazy`, so it won't re-fire. Also
      // fires on the first render of an item authored `expanded lazy`: it starts
      // open and empty, so it must still fetch its children.
      if (this.expanded && this.lazy) this.dispatchEvent(new LazyLoadEvent());
      // expand/collapse report a transition, so neither fires on the first
      // render: Lit lists `expanded` there with its initial value, which is not a
      // change. Compare open/closed rather than raw values: a framework binding
      // can write `undefined` (React 19: `expanded={open || undefined}`), and
      // `undefined` → `true` is a real open while `false` ↔ `undefined` is not.
      const wasOpen = Boolean(changed.get('expanded'));
      // oxlint-disable-next-line typescript/no-unnecessary-type-conversion -- typed boolean, but a binding can write `undefined` at runtime.
      const isOpen = Boolean(this.expanded);
      if (this._rendered && wasOpen !== isOpen) {
        this.dispatchEvent(this.expanded ? new ExpandEvent() : new CollapseEvent());
      }
    }

    if (changed.has('selected') || changed.has('indeterminate')) this._reflectSelection();

    if (changed.has('disabled')) {
      this._aria('ariaDisabled', 'aria-disabled', this.disabled ? 'true' : null);
    }

    if (changed.has('loading')) {
      this._aria('ariaBusy', 'aria-busy', this.loading ? 'true' : null);
    }

    this._rendered = true;
  }

  /** Leaf items omit `aria-expanded` entirely; branches reflect their state. */
  private _reflectExpanded() {
    // Not `String(this.expanded)`: a binding that writes `undefined` would
    // expose the invalid `aria-expanded="undefined"`.
    const state = this.expanded ? 'true' : 'false';
    this._aria('ariaExpanded', 'aria-expanded', this.isLeaf() ? null : state);
  }

  private _reflectSelection() {
    const state = this.selected ? 'true' : 'false';
    const kind = this._selectionState;
    const checked = this.indeterminate ? 'mixed' : state;
    this._aria('ariaSelected', 'aria-selected', kind === 'selected' ? state : null);
    this._aria('ariaChecked', 'aria-checked', kind === 'checked' ? checked : null);
  }

  /**
   * Write an ARIA state to BOTH ElementInternals (the semantic source, in the
   * accessibility tree) and a content attribute (so `[aria-*]` CSS / query / test
   * selectors keep matching — same belt-and-suspenders as the mirrored `role`).
   * A `null` value clears both.
   */
  private _aria(key: keyof ElementInternals, attr: string, value: string | null) {
    (this._internals as unknown as Record<string, string | null>)[key] = value;
    if (value === null) this.removeAttribute(attr);
    else this.setAttribute(attr, value);
  }

  private _syncChildren() {
    // Auto-slot nested tree-items into the `children` slot so they render in the group container,
    // while label text/elements remain in the default slot.
    const childTag = tagName('tree-item').toUpperCase();
    let count = 0;
    for (const child of Array.from(this.children) as HTMLElement[]) {
      if (child.tagName === childTag) {
        count++;
        if (child.slot !== 'children') child.slot = 'children';
      }
    }
    // `expanded` stays as written on an item that has no children (yet): they
    // may be on their way, from a framework, a slow page or a refresh.
    const hasChildren = count > 0;
    if (hasChildren !== this._hasChildren) {
      this._hasChildren = hasChildren;
      toggleState(this._internals, 'has-children', hasChildren);
      // The template picks its icon slot from `isLeaf()`.
      this.requestUpdate();
    }
    this._reflectExpanded();
  }

  /** Toggle expand state. Opening a `lazy` item emits `lazy-load` (via `updated`). */
  toggle() {
    if (this.isLeaf()) return;
    // lazy-load is emitted centrally from `updated()` on the expand transition.
    this.expanded = !this.expanded;
  }

  override render() {
    return html`
      <div
        class="item"
        part="row"
      >
        <span
          class="expand"
          part="expand-button"
          aria-hidden="true"
        >
          ${
            this.loading
              ? html`<span class="spinner"></span>`
              : this.expanded || this.isLeaf()
                ? html`<slot name="collapse-icon"><span class="expand-glyph"></span></slot>`
                : html`<slot name="expand-icon"><span class="expand-glyph"></span></slot>`
          }
        </span>

        <input
          class="checkbox ${cls('checkbox')}"
          part="checkbox"
          type="checkbox"
          tabindex="-1"
          aria-hidden="true"
          .checked=${this.selected}
          .indeterminate=${this.indeterminate}
          ?disabled=${this.disabled}
        />

        <slot name="prefix"></slot>
        <span
          class=${this._isMatch ? 'label match' : 'label'}
          part="label"
          ><slot></slot
        ></span>
        <slot name="suffix"></slot>
      </div>

      <div
        class="branch"
        part="branch"
      >
        <div
          class="content"
          part="content"
        >
          <slot name="content"></slot>
        </div>
        <div
          class="children"
          part="children"
          role="group"
        >
          <slot name="children"></slot>
        </div>
      </div>
    `;
  }
}
