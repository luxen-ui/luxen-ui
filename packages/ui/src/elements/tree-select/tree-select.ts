import { html, nothing, unsafeCSS, type PropertyValues } from 'lit';
import { property, state } from 'lit/decorators.js';
import type { Placement } from '../../shared/placement.js';
import { LuxenFormAssociatedElement } from '../../shared/luxen-form-associated-element.js';
import { PopoverController } from '../../shared/controllers/popover.js';
import { FormLabelsController } from '../../shared/controllers/form-labels.js';
import { LocalizeController } from '../../shared/localize.js';
import { reportsToUser, watchSubmitAttempts } from '../../shared/submit-attempt.js';
import { cls, tagName } from '../../registry.js';
import hostStyles from '../../shared/styles/host.styles.js';
import visuallyHiddenStyles from '../../shared/styles/visually-hidden.styles.js';
import pickerCoreStyles from '../../shared/styles/picker-core.styles.js';
import rawStyles from './tree-select.shadow.css?inline';
import '../tree/index.js';
import '../tree-item/index.js';
import type { Tree } from '../tree/tree.js';
import type { TreeItem } from '../tree-item/tree-item.js';
import { ShowEvent } from '../../events/show.js';
import { AfterShowEvent } from '../../events/after-show.js';
import { HideEvent } from '../../events/hide.js';
import { AfterHideEvent } from '../../events/after-hide.js';
import { TreeSelectChangeEvent } from './events.js';
export { TreeSelectChangeEvent } from './events.js';

const styles = unsafeCSS(rawStyles);

export type { Placement };

export type TreeSelectSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';
export type TreeSelectPathPosition = 'start' | 'end';

interface TreeSelectEventMap {
  change: TreeSelectChangeEvent;
}

/**
 * @summary Picks one item in a tree, such as a floor in a building or a category in a catalog.
 *
 * A form field that opens an `<l-tree>` in a panel. The field shows the picked
 * item with the branches around it, after it or before it (`path-position`).
 *
 * Every item with a `value` can be picked, branches included; one without only
 * opens and closes. Put `selection="leaf"` on the `<l-tree>` when only the items
 * without children are values. The multiple selection of `<l-tree>` is not
 * supported here.
 *
 * @example
 * ```html
 * <l-tree-select label="Location" name="location" placeholder="Choose a location">
 *   <l-tree>
 *     <l-tree-item value="lyon">Lyon
 *       <l-tree-item value="lyon-a">Building A</l-tree-item>
 *     </l-tree-item>
 *   </l-tree>
 * </l-tree-select>
 * ```
 *
 * @slot - One `<l-tree>`, whose items carry a `value`. A `selected` item gives the initial value. Its rows are as tall as those of `<l-select>`: set `--row-height` on the tree for another height.
 *
 * @event change - Fired when the user picks another item or clears the value. Bubbles. Not cancelable. Properties: `value: string`.
 * @event show - Fired before the panel opens. Cancelable.
 * @event after-show - Fired after the open animation completes. Not cancelable.
 * @event hide - Fired before the panel closes. Cancelable.
 * @event after-hide - Fired after the close animation completes. Not cancelable.
 *
 * @csspart trigger - The button that opens the panel.
 * @csspart value - The box around the picked item and its path, in the trigger.
 * @csspart label - The picked item alone.
 * @csspart path - The branches around the picked item.
 * @csspart chevron - The trigger chevron.
 * @csspart clear - The clear button.
 * @csspart panel - The floating panel.
 * @csspart search - The search input.
 * @csspart tree - The box around the tree, which scrolls.
 * @csspart empty - The "no results" message.
 *
 * @cssproperty [--height=var(--l-form-control-height)] - Control height. The clear button and the chevron
 *   each take a square of this height (borders excluded).
 * @cssproperty [--border-radius=var(--l-form-control-border-radius)] - Trigger and panel radius.
 * @cssproperty [--background-color=var(--l-color-bg-surface-overlay)] - Panel background.
 * @cssproperty [--path-color=var(--l-color-text-secondary)] - Color of the path shown with the picked item.
 * @cssproperty --separator - What stands after each branch with `path-position="start"`: any text
 *   (e.g. `'/'`) or a `url()` image. Unset, a thin chevron is drawn. Mirrored in right-to-left, and
 *   not read by screen readers.
 * @cssproperty [--separator-color=var(--l-color-text-tertiary)] - Color of the chevron, or of the text
 *   in `--separator`. An image keeps its own colors.
 * @cssproperty [--caret-icon=var(--l-icon-chevron-down)] - Chevron glyph as a `url()`, for this element alone.
 * @cssproperty [--clear-icon=var(--l-icon-clear)] - Clear button glyph as a `url()`, for this element alone.
 *
 * @customElement l-tree-select
 */
// oxlint-disable-next-line typescript/no-unsafe-declaration-merging -- typed addEventListener overloads merged below; no uninitialized properties.
export class TreeSelect extends LuxenFormAssociatedElement {
  static override styles = [hostStyles, visuallyHiddenStyles, pickerCoreStyles, styles];

  // Clicking the field's `<label>`, calling `focus()` and `autofocus` reach the
  // trigger, the first focusable element inside, as on a native `<select>`.
  static override shadowRootOptions = {
    ...LuxenFormAssociatedElement.shadowRootOptions,
    delegatesFocus: true,
  };

  private _localize = new LocalizeController(this);
  private _labels = new FormLabelsController(this);

  private _floating = new PopoverController(this, {
    getTriggerElement: () => this._triggerEl,
    getFloatingElement: () => this._panelEl,
    getArrowElement: () => null,
  });

  /** Placeholder shown in the field when nothing is picked. */
  @property()
  accessor placeholder = '';

  /**
   * Accessible name of the field and its tree. Leave it empty to take the name from a
   * `<label for>` pointing at the element, a `<label>` wrapping it, or the label of its `l-form-field`;
   * set, it wins over them.
   */
  @property()
  accessor label = '';

  /** Control size. */
  @property({ reflect: true })
  accessor size: TreeSelectSize = 'md';

  /** Show a search box above the tree. */
  @property({ type: Boolean, reflect: true })
  accessor searchable = false;

  /** Show a button to clear the value. */
  @property({ type: Boolean, reflect: true, attribute: 'with-clear' })
  accessor withClear = false;

  /** Panel placement relative to the field. */
  @property()
  accessor placement: Placement = 'bottom-start';

  /**
   * Where the branches around the picked item go: `end`, after it, from the closest to the
   * farthest; `start`, before it, from the root down, as in a breadcrumb. In a narrow field,
   * `start` leaves out whole branches, the root first.
   */
  @property({ reflect: true, attribute: 'path-position' })
  accessor pathPosition: TreeSelectPathPosition = 'end';

  @state() private accessor _open = false;
  @state() private accessor _query = '';
  /** Number of items the search finds. */
  @state() private accessor _matchCount = 0;

  private _value = '';
  private _defaultValue = '';
  /** The value was read from the markup on the first connection. */
  private _seeded = false;
  /** Neither the page nor the user has set the value yet: a `selected` item that arrives later may. */
  private _pristine = true;
  /** Changes on each opening and closing: only the latest one fires its `after-*` event. */
  private _transition = 0;
  private _observer?: MutationObserver;
  private _resizeObserver?: ResizeObserver;
  private _textObserver?: ResizeObserver;
  /** The nodes `_textObserver` follows: the picked item and its path. */
  private _texts: Element[] = [];
  private _tree: Tree | null = null;
  /** The name this element gave the tree, which had none. */
  private _givenName: string | null = null;

  /** The `value` of the picked item. The attribute, or the `selected` item, gives the initial one. */
  @property()
  get value(): string {
    return this._value;
  }
  set value(value: string) {
    // oxlint-disable-next-line typescript/no-unnecessary-condition, typescript/no-unnecessary-type-conversion -- a framework binding can write a number, `undefined` or `null`.
    this._value = String(value ?? '');
    if (this._value || this._seeded) this._pristine = false;
    this._syncState();
    this._syncSelection();
  }

  private get _name(): string {
    return this.label || this._labels.text;
  }

  private get _triggerEl() {
    return this.shadowRoot?.querySelector<HTMLElement>('.trigger') ?? null;
  }
  private get _valueEl() {
    return this.shadowRoot?.querySelector<HTMLElement>('.value') ?? null;
  }
  private get _panelEl() {
    return this.shadowRoot?.querySelector<HTMLElement>('.panel') ?? null;
  }
  private get _searchEl() {
    return this.shadowRoot?.querySelector<HTMLInputElement>('.search') ?? null;
  }
  private get _treeBox() {
    return this.shadowRoot?.querySelector<HTMLElement>('.tree') ?? null;
  }

  override get validationTarget() {
    return this._triggerEl ?? undefined;
  }

  constructor() {
    super();
    this.addEventListener('invalid', this._onInvalid);
    this.addEventListener('click', this._onHostClick);
  }

  override connectedCallback() {
    super.connectedCallback();
    watchSubmitAttempts();
    // Items may arrive after the element, load later, or be reworded: the closed
    // field follows them.
    this._observer = new MutationObserver((records) => {
      const selectedOnly = records.every((record) => record.attributeName === 'selected');
      if (!selectedOnly || this._otherSelected()) this._readTree();
    });
    this._observer.observe(this, {
      childList: true,
      subtree: true,
      characterData: true,
      attributeFilter: ['value', 'selected'],
    });
    this._readTree();
    if (!this._seeded) {
      this._seeded = true;
      this._defaultValue = this._value;
    }
    this._syncState();
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this._observer?.disconnect();
    // The browser closes the popover of a removed element: follow it.
    if (this._open) this._resetOpenState();
    this._endSearch();
  }

  protected override willUpdate(changed: PropertyValues) {
    if (changed.has('required')) this._syncState();
  }

  protected override firstUpdated() {
    this._resizeObserver = new ResizeObserver(this._fitValue);
    this._resizeObserver.observe(this._valueEl!);
    // A font that arrives late or a style of the page changes the width of the text,
    // not that of its box. In the next frame: fitting resizes what is observed here,
    // which the browser reports as an error when it happens in the callback.
    this._textObserver = new ResizeObserver(() => requestAnimationFrame(this._fitValue));
  }

  /** Follow the texts of the field, which another item or `pathPosition` replaces. */
  private _observeTexts() {
    const texts = [...(this._valueEl?.children ?? [])];
    if (texts.length === this._texts.length && texts.every((el, i) => el === this._texts[i]))
      return;
    this._texts = texts;
    this._textObserver?.disconnect();
    for (const text of texts) this._textObserver?.observe(text);
  }

  protected override updated(changed: PropertyValues) {
    this._fitValue();
    this._observeTexts();
    // The trigger exists only now: anchor the message.
    if (changed.has('required')) this._updateValidity();
    this._describe(this._triggerEl);
    this._nameTree();
    if (this.disabled && this._open) {
      queueMicrotask(() => {
        if (!this.disabled || !this._open) return;
        this.hide({ focusTrigger: false });
        // A disabled field stays closed, even when a listener cancels `hide`.
        if (this._open) this._close(false);
      });
    }
  }

  override formResetCallback() {
    this._value = this._defaultValue;
    super.formResetCallback();
    this._syncState();
    this._syncSelection();
  }

  override formStateRestoreCallback(state: string) {
    this.value = state;
  }

  // --- Tree (light DOM, owned by the page) ---

  private _readTree() {
    const tree = this.querySelector<Tree>(tagName('tree'));
    if (tree !== this._tree) {
      if (this._tree) {
        this._tree._onPick = this._tree._onSearch = null;
        if (this._query) this._tree.query = '';
      }
      this._tree = tree;
      this._givenName = null;
      if (tree) {
        customElements.upgrade(tree);
        tree._onPick = (item) => this._pick(item);
        tree._onSearch = () => (this._matchCount = tree.getMatches().length);
        // It may come while the user is already searching.
        if (this._query) tree.query = this._query;
      } else {
        this._matchCount = 0;
      }
    }
    if (this._pristine) {
      const selected = this._otherSelected();
      if (selected?.value) {
        this._value = this._defaultValue = selected.value;
        this._syncState();
      }
    }
    this._syncSelection();
  }

  private _items(): TreeItem[] {
    // An item the parser has just added may not be upgraded yet.
    return (this._tree?.getAllItems() ?? []).filter((item) => typeof item.value === 'string');
  }

  /** The picked item, once it is there. An empty value is the item with `value=""`, if any. */
  private _pickedItem(): TreeItem | undefined {
    return this._items().find((item) => item._hasValue && item.value === this._value);
  }

  /**
   * An item the page has just selected, while the field shows another one or none.
   * A tree may also refuse the picked item (`selection="leaf"`): that is not for
   * the field to undo, or the two would never stop.
   */
  private _otherSelected(): TreeItem | undefined {
    const picked = this._pickedItem();
    return this._items().find((item) => item.selected && item !== picked);
  }

  /** Show the value in the tree, which never fires an event for it. */
  private _syncSelection() {
    const picked = this._pickedItem();
    for (const item of this._items()) {
      const selected = item === picked;
      if (item.selected !== selected) item.selected = selected;
    }
    this.requestUpdate();
  }

  /** The branches around an item, from the root. */
  private _pathTo(item: TreeItem): TreeItem[] {
    const path: TreeItem[] = [];
    const tag = tagName('tree-item');
    for (let parent = item.parentElement; parent?.localName === tag;) {
      path.unshift(parent as TreeItem);
      parent = parent.parentElement;
    }
    return path;
  }

  /** A tree needs a name, and this one is that of the field, unless the page gave another. */
  private _nameTree() {
    const tree = this._tree;
    if (!tree || tree.hasAttribute('aria-labelledby')) return;
    const current = tree.getAttribute('aria-label');
    if (current !== this._givenName || current === this._name) return;
    if (this._name) tree.setAttribute('aria-label', this._name);
    else tree.removeAttribute('aria-label');
    this._givenName = this._name || null;
  }

  // --- Validity ---

  /** Called as soon as the value changes, not after the render: a `change` listener reads the form. */
  private _syncState() {
    this._syncFormValue(this._value);
    this._updateValidity();
  }

  private _updateValidity() {
    // The page's message stays until the page clears it, like on a native field.
    if (this.validity.customError) return;
    if (this.required && !this._value) {
      this.setValidity({ valueMissing: true }, this._localize.term('selectOption'));
    } else {
      this.setValidity({});
    }
  }

  override setCustomValidity(message: string): void {
    super.setCustomValidity(message);
    if (!message) this._updateValidity();
    this.requestUpdate();
  }

  override reportValidity(): boolean {
    const valid = super.reportValidity();
    this.requestUpdate();
    return valid;
  }

  /** From now on, an invalid value shows (`aria-invalid`, `:state(user-invalid)`). */
  private _markInteracted() {
    if (this.hasInteracted) return;
    this.hasInteracted = true;
    this.requestUpdate();
  }

  // A refused submission shows the error, as on a native field. A silent
  // `checkValidity()` fires the same event and must not.
  private _onInvalid = async (e: Event) => {
    if (await reportsToUser(e, this)) this._markInteracted();
  };

  // --- Open / close ---

  /** Opens the panel. Does nothing when the field is disabled or already open, or when a listener cancels the `show` event. */
  show() {
    if (this._open || this.disabled || !this.isConnected) return;
    if (!this.dispatchEvent(new ShowEvent())) return;
    // Opened again while it was closing.
    this._endSearch();
    this._open = true;
    this._transition++;
    // The branches that lead to the picked item open, so it is in view.
    const picked = this._pickedItem();
    if (picked) for (const branch of this._pathTo(picked)) branch.expanded = true;
    void this.updateComplete.then(async () => {
      await this._tree?.updateComplete;
      const panel = this._panelEl;
      // Closed, removed or already shown while the render was pending.
      if (!panel || !this._open || !this.isConnected || panel.matches(':popover-open')) return;
      panel.showPopover();
      this._floating.startPositioning({
        placement: this.placement,
        distance: 4,
        minWidth: 'trigger',
        fitViewport: true,
      });
      const entry = this._tree?._entryItem();
      (this._searchEl ?? entry ?? panel).focus();
      this._scrollTo(picked);
      document.addEventListener('pointerdown', this._onDocumentPointerDown, true);
      const transition = ++this._transition;
      await this._afterTransitions(panel);
      if (transition === this._transition) this.dispatchEvent(new AfterShowEvent());
    });
  }

  /** Closes the panel and moves focus back to the field, unless called with `{ focusTrigger: false }`. Does nothing when a listener cancels the `hide` event. */
  hide(options: { focusTrigger?: boolean } = {}) {
    const { focusTrigger = true } = options;
    if (!this._open) return;
    if (!this.dispatchEvent(new HideEvent())) return;
    this._close(focusTrigger);
  }

  private _close(focusTrigger: boolean) {
    // Before the panel goes, or hiding it would drop the focus on the page.
    if (focusTrigger) this._triggerEl?.focus();
    const panel = this._panelEl;
    if (panel?.matches(':popover-open')) panel.hidePopover();
    this._resetOpenState();
    const transition = this._transition;
    void this._afterTransitions(panel).then(() => {
      if (transition !== this._transition) return;
      // Only now: the panel would change size while it fades out.
      this._endSearch();
      this.dispatchEvent(new AfterHideEvent());
    });
  }

  private _resetOpenState() {
    this._open = false;
    this._transition++;
    this._floating.stopPositioning();
    document.removeEventListener('pointerdown', this._onDocumentPointerDown, true);
  }

  /** The panel opens and closes with CSS transitions: resolves once they are over. */
  private async _afterTransitions(panel: HTMLElement | null) {
    await Promise.allSettled(panel?.getAnimations().map((a) => a.finished) ?? []);
  }

  /** Bring an item to the middle of the box. Scrolls the box alone, where `scrollIntoView()` could scroll the page. */
  private _scrollTo(item: TreeItem | undefined) {
    const box = this._treeBox;
    const row = item?.shadowRoot?.querySelector('[part="row"]')?.getBoundingClientRect();
    // No height: the item is left out by the page, or in a closed branch.
    if (!box || !row?.height) return;
    const { top, height } = box.getBoundingClientRect();
    box.scrollTop += row.top - top - (height - row.height) / 2;
  }

  private _onDocumentPointerDown = (e: PointerEvent) => {
    // popover="manual" does not light-dismiss; do it ourselves.
    if (e.composedPath().includes(this)) return;
    this._markInteracted();
    this.hide({ focusTrigger: false });
  };

  /** Focus that goes elsewhere in the page (`Tab`) closes the panel behind it. */
  private _onFocusOut = (e: FocusEvent) => {
    const next = e.relatedTarget as Node | null;
    if (next && (this.contains(next) || this.shadowRoot?.contains(next))) return;
    // The panel is open and the focus goes nowhere: the window lost it, or a
    // press on the page is under way, which `_onDocumentPointerDown` handles.
    if (this._open && !next) return;
    this._markInteracted();
    // Once focus has moved on. Hiding the panel first removes the focused
    // element, and Firefox then restarts Tab from the top of the page.
    if (this._open) setTimeout(() => this.hide({ focusTrigger: false }));
  };

  // --- Selection ---

  /** A value set by the user: update the form, then tell the page. */
  private _setByUser(value: string) {
    this._pristine = false;
    this._value = value;
    this._markInteracted();
    this._syncState();
    this._syncSelection();
    this.dispatchEvent(new TreeSelectChangeEvent(value));
  }

  private _pick(item: TreeItem) {
    // Nothing to submit: the item only groups others. The tree has just selected it.
    if (!item._hasValue) {
      this._syncSelection();
      item.toggle();
      return;
    }
    // Picking the current item again closes the panel; nothing changed.
    if (item.value !== this._value) this._setByUser(item.value);
    this.hide();
  }

  private _clear() {
    if (this._open) (this._searchEl ?? this._tree?._entryItem())?.focus();
    else this._triggerEl?.focus();
    this._setByUser('');
  }

  // --- Search ---

  private _search(query: string) {
    this._query = query;
    if (this._tree) this._tree.query = query;
  }

  private _endSearch() {
    // A `query` the page wrote on the tree itself is not ours to empty.
    if (this._query) this._search('');
    this._treeBox?.style.removeProperty('min-inline-size');
  }

  private _onSearchInput = (e: Event) => {
    // The native `input` is composed: the page and an `l-form-field` would take
    // the query for a change of the value.
    e.stopPropagation();
    // The panel keeps its width as the results come and go.
    const box = this._treeBox;
    if (box && !this._query) box.style.minInlineSize = `${box.offsetWidth}px`;
    this._search((e.target as HTMLInputElement).value);
    void this._scrollToResults();
  };

  /**
   * The former scroll position means nothing in another list: show the first
   * results, or the picked item again once the search box is emptied.
   */
  private async _scrollToResults() {
    // The tree filters its items, then the box shows again after "No results":
    // it cannot scroll before.
    await this._tree?.updateComplete;
    await this.updateComplete;
    const box = this._treeBox;
    if (!box || !this._open) return;
    box.scrollTop = 0;
    if (!this._query.trim()) this._scrollTo(this._pickedItem());
  }

  // --- Keyboard and pointer ---

  private _onTriggerClick = () => {
    if (this._open) this.hide();
    else this.show();
  };

  private _onTriggerKeyDown = (e: KeyboardEvent) => {
    if (this._open || (e.key !== 'ArrowDown' && e.key !== 'ArrowUp')) return;
    e.preventDefault();
    this.show();
  };

  // A click on the field's `<label>` lands on the host itself. Safari does not
  // delegate the focus then, so give it to the trigger.
  private _onHostClick = (e: Event) => {
    if (e.composedPath()[0] === this && !this._open) this._triggerEl?.focus();
  };

  // Escape closes the panel from anywhere in the element, the clear button
  // included. Canceled, so a dialog around it stays open.
  private _onKeyDown = (e: KeyboardEvent) => {
    if (e.key !== 'Escape' || !this._open || e.isComposing) return;
    e.preventDefault();
    this.hide();
  };

  private _onPanelKeyDown = (e: KeyboardEvent) => {
    if (e.isComposing) return;
    if (e.target === this._searchEl) {
      if (e.key !== 'ArrowDown') return;
      e.preventDefault();
      this._tree?._entryItem()?.focus();
    } else if (e.key === 'ArrowUp' && e.target === this._tree?._visibleItems()[0]) {
      // Up from the first item goes back to the search box.
      this._searchEl?.focus();
    }
  };

  // A press on the padding or on "No results" keeps the focus where it is. One
  // in the tree is the tree's, and the page's own controls in a row take theirs.
  private _onPanelMouseDown = (e: MouseEvent) => {
    if (e.target !== this._searchEl && !this._tree?.contains(e.target as Node)) e.preventDefault();
  };

  // --- Render ---

  /** The picked item and the branches around it, in the order the field shows them. */
  private _valueLabels(item: TreeItem): string[] {
    const labels = [...this._pathTo(item), item].map((part) => part.getTextLabel());
    // From the closest branch to the farthest: this path is cut at its end, and
    // the closest branch is what tells two items of the same name apart.
    return this.pathPosition === 'start' ? labels : labels.reverse();
  }

  private _renderValue() {
    const item = this._pickedItem();
    if (!item) return html`<span class="placeholder">${this.placeholder}</span>`;
    const labels = this._valueLabels(item);
    if (this.pathPosition === 'start') {
      const label = labels.pop();
      // The separators are drawn by the stylesheet; the commas are for screen readers.
      const path = html`<span
        class="path"
        part="path"
        ><span
          class="branch more"
          aria-hidden="true"
          hidden
          >…</span
        >${labels.map(
          (branch) =>
            html`<span class="branch"
              >${branch}<span class=${cls('visually-hidden')}>, </span></span
            >`,
        )}</span
      >`;
      return html`${labels.length > 0 ? path : nothing}<span
          class="label"
          part="label"
          >${label}</span
        >`;
    }
    const [label, ...path] = labels;
    return html`<span
        class="label"
        part="label"
        >${label}</span
      >${
        path.length > 0
          ? html` <span
              class="path"
              part="path"
              >${path.join(', ')}</span
            >`
          : nothing
      }`;
  }

  /**
   * Fit the picked item in the field. A path before it loses whole branches, the
   * farthest first; the label shortens last. What is cut stays in the text that
   * screen readers get, and in a tooltip for the pointer.
   */
  private _fitValue = () => {
    const value = this._valueEl;
    if (!value) return;
    const more = value.querySelector<HTMLElement>('.more');
    const branches = [...value.querySelectorAll('.branch:not(.more)')];
    for (const branch of branches) branch.classList.remove(cls('visually-hidden'));
    if (more) more.hidden = true;
    value.style.flex = value.style.inlineSize = '';

    const item = this._pickedItem();
    if (!item) {
      value.removeAttribute('title');
      return;
    }

    // In fractions of a pixel: `scrollWidth` is rounded, and misses an ellipsis
    // drawn for less than one.
    const width = () => parseFloat(getComputedStyle(value).inlineSize);
    const room = width() + 0.05;
    value.style.flex = 'none';
    value.style.inlineSize = 'max-content';
    const whole = width();
    let cut = 0;
    while (cut < branches.length && width() > room) {
      branches[cut++].classList.add(cls('visually-hidden'));
      more!.hidden = false;
    }
    value.style.flex = '';
    // A field as wide as its content always asks for the room of the whole path: it
    // would stay narrow once there is room again. In whole pixels, so that losing a
    // branch does not change its size by a fraction. `whole` is not a number while
    // the field is not displayed.
    value.style.inlineSize = branches.length > 0 && whole ? `${Math.ceil(whole)}px` : '';

    if (whole > room) value.title = this._valueLabels(item).join(', ');
    else value.removeAttribute('title');
  };

  override render() {
    // A disabled field is not validated.
    const invalid =
      !this.disabled && (this._flaggedInvalid || (this.hasInteracted && !this.validity.valid));
    const searching = this._query.trim() !== '';
    const empty = searching && this._matchCount === 0;
    const status =
      !this._open || !searching
        ? ''
        : empty
          ? this._localize.term('noResults')
          : this._localize.term('resultCount', this._matchCount);

    return html`
      <div
        class="base"
        @keydown=${this._onKeyDown}
        @focusout=${this._onFocusOut}
      >
        <button
          class="trigger"
          part="trigger"
          type="button"
          role="combobox"
          ?disabled=${this.disabled}
          aria-haspopup="dialog"
          aria-expanded=${this._open ? 'true' : 'false'}
          aria-controls="panel"
          aria-label=${this._name || nothing}
          aria-required=${this.required ? 'true' : nothing}
          aria-invalid=${invalid ? 'true' : nothing}
          @click=${this._onTriggerClick}
          @keydown=${this._onTriggerKeyDown}
        >
          <span
            class="value"
            part="value"
            >${this._renderValue()}</span
          >
          <span
            class="chevron"
            part="chevron"
            aria-hidden="true"
          ></span>
        </button>
        ${
          this.withClear && this._value
            ? html`<button
                class="clear-button"
                part="clear"
                type="button"
                ?disabled=${this.disabled}
                aria-label=${this._localize.term('clear')}
                @click=${this._clear}
              ></button>`
            : nothing
        }

        <div
          class="panel"
          part="panel"
          id="panel"
          popover="manual"
          role="dialog"
          tabindex="-1"
          aria-label=${this._name || this._localize.term('options')}
          @keydown=${this._onPanelKeyDown}
          @mousedown=${this._onPanelMouseDown}
        >
          ${
            this.searchable
              ? html`<div class="search-row">
                  <input
                    class="search"
                    part="search"
                    type="text"
                    role="searchbox"
                    autocomplete="off"
                    spellcheck="false"
                    .value=${this._query}
                    .placeholder=${this._localize.term('search')}
                    aria-label=${this._localize.term('search')}
                    @input=${this._onSearchInput}
                  />
                </div>`
              : nothing
          }
          <div
            class="tree"
            part="tree"
            tabindex="-1"
            ?hidden=${empty}
          >
            <slot></slot>
          </div>
          ${
            empty
              ? html`<div
                  class="empty"
                  part="empty"
                >
                  ${this._localize.term('noResults')}
                </div>`
              : nothing
          }
        </div>

        <div
          class=${cls('visually-hidden')}
          aria-live="polite"
        >
          ${status}
        </div>
      </div>
    `;
  }
}

// Typed addEventListener: `change` collides with lib.dom.
export interface TreeSelect {
  addEventListener<K extends keyof TreeSelectEventMap>(
    type: K,
    listener: (this: TreeSelect, ev: TreeSelectEventMap[K]) => void,
    options?: boolean | AddEventListenerOptions,
  ): void;
  addEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject,
    options?: boolean | AddEventListenerOptions,
  ): void;
  removeEventListener<K extends keyof TreeSelectEventMap>(
    type: K,
    listener: (this: TreeSelect, ev: TreeSelectEventMap[K]) => void,
    options?: boolean | EventListenerOptions,
  ): void;
  removeEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject,
    options?: boolean | EventListenerOptions,
  ): void;
}
