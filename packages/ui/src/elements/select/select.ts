import { html, nothing, unsafeCSS } from 'lit';
import type { PropertyValues } from 'lit';
import { html as staticHtml, unsafeStatic } from 'lit/static-html.js';
import { property, state } from 'lit/decorators.js';
import { live } from 'lit/directives/live.js';
import { repeat } from 'lit/directives/repeat.js';
import { unsafeHTML } from 'lit/directives/unsafe-html.js';
import type { Placement } from '../../shared/placement.js';
import { LuxenFormAssociatedElement } from '../../shared/luxen-form-associated-element.js';
import { PopoverController } from '../../shared/controllers/popover.js';
import { ListboxNavController } from '../../shared/controllers/listbox-nav.js';
import { DatalistObserverController } from '../../shared/controllers/datalist-observer.js';
import { FormLabelsController } from '../../shared/controllers/form-labels.js';
import { SlotTextController } from '../../shared/controllers/slot-text.js';
import { LocalizeController } from '../../shared/localize.js';
import { MoveAnimation } from '../../shared/move-animation.js';
import { RichHighlighter, highlightText, normalize } from '../../shared/highlight.js';
import { cls, tagName, uniqueId } from '../../registry.js';
import { staticTag } from '../../static-tag.js';
import { groupTitleOf, readOptions, renderOptionGroups } from '../../shared/datalist-options.js';
import type { OptionItem } from '../../shared/datalist-options.js';
import { adoptRichContentStyles } from '../../shared/rich-option.js';
import hostStyles from '../../shared/styles/host.styles.js';
import visuallyHiddenStyles from '../../shared/styles/visually-hidden.styles.js';
import suffixStyles from '../../shared/styles/select-item-suffix.styles.js';
import pickerCoreStyles from '../../shared/styles/picker-core.styles.js';
import selectItemStyles from '../../shared/styles/select-item.styles.js';
import rawStyles from './select.shadow.css?inline';
// Registers the chip element used to render selected values in multiple mode.
import '../tag/index.js';
// Registers the spinner shown while `loading`.
import '../spinner/index.js';
import { ShowEvent } from '../../events/show.js';
import { AfterShowEvent } from '../../events/after-show.js';
import { HideEvent } from '../../events/hide.js';
import { AfterHideEvent } from '../../events/after-hide.js';
import { reportsToUser, watchSubmitAttempts } from '../../shared/submit-attempt.js';
import { SelectChangeEvent, SelectSearchEvent } from './events.js';
export { SelectChangeEvent, SelectSearchEvent } from './events.js';

const styles = unsafeCSS(rawStyles);

export type { Placement };

export type SelectSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

/** A single option read from the `<datalist>`. */
export type SelectItem = OptionItem;

/** Default filter: accent/case-insensitive, every space-separated keyword must match. */
export type SelectFilter = (item: SelectItem, query: string) => boolean;

const defaultFilter: SelectFilter = (item, query) => {
  if (!query) return true;
  const label = normalize(item.label);
  return normalize(query)
    .split(/\s+/)
    .filter(Boolean)
    .every((kw) => label.includes(kw));
};

/** What the form value and the validity are computed from. */
const STATE_PROPERTIES = ['_values', 'multiple', 'name', 'required'];

interface SelectEventMap {
  change: SelectChangeEvent;
  search: SelectSearchEvent;
}

/**
 * A button-triggered, searchable select. A trigger shows the current selection,
 * opening a popover with a search box and a `role="listbox"` of options authored
 * as a native `<datalist>` of `<option>`, in titled groups with `<optgroup>` —
 * the same authoring surface as `l-combobox` and the native `.l-select`.
 * Form-associated.
 *
 * @summary Picks one or more options from a list.
 *
 * A searchable select with a button trigger and a popover listbox.
 *
 * @example
 * ```html
 * <l-select label="Country" name="country" placeholder="Select a country…">
 *   <datalist>
 *     <option value="us">United States</option>
 *     <option value="fr" selected>France</option>
 *   </datalist>
 * </l-select>
 * ```
 *
 * @event change - Fired when the user changes the selection. Bubbles. Not cancelable. Properties: `value: string | string[]`.
 * @event search - Fired as the user types in the search box, and with an empty `value` when the list closes on a query. Not cancelable. Properties: `value: string` (the query), `isComposing: boolean` (text still being composed, IME).
 * @event show - Fired before the list opens. Cancelable.
 * @event after-show - Fired after the open animation completes. Not cancelable.
 * @event hide - Fired before the list closes. Cancelable.
 * @event after-hide - Fired after the close animation completes. Not cancelable.
 *
 * @slot empty - Shown when the list has no option to show. Defaults to a localized "No results". Text only: the focus stays in the list, so a link or a button there is out of reach of the keyboard.
 *
 * @csspart select - The host wrapper.
 * @csspart trigger - The button that opens the listbox.
 * @csspart value - The selection display inside the trigger.
 * @csspart tag - Each chip of a selected value, with `multiple`.
 * @csspart chevron - The trigger chevron.
 * @csspart clear - The clear button.
 * @csspart panel - The floating popover panel.
 * @csspart search - The search input.
 * @csspart listbox - The options container.
 * @csspart option - Each option row.
 * @csspart group-label - The title of a group of options, from the `label` of its `<optgroup>`.
 * @csspart empty - The message shown when the list has no option to show.
 * @csspart loading - The "Loading" row shown under the options while `loading`.
 *
 * @cssproperty [--height=var(--l-form-control-height)] - Control height. The clear button and the chevron
 *   each take a square of this height (borders excluded), so their hit area and spacing follow it.
 * @cssproperty [--l-form-control-icon-size=1em] - Glyph size of the clear button and the chevron (global form-control
 *   token; set it here or on any ancestor). Changes the glyph only — the hit area follows `--height`.
 * @cssproperty [--caret-icon=var(--l-icon-chevron-down)] - Chevron glyph as a `url()`, for this element alone. Masked, so its color comes from
 *   the control, not the image. Re-skin `--l-icon-chevron-down` on `:root` to change every chevron at once.
 * @cssproperty [--clear-icon=var(--l-icon-clear)] - Clear button glyph as a `url()`, for this element alone. Re-skin `--l-icon-clear` on
 *   `:root` to change every clear button at once.
 * @cssproperty [--border-radius] - Trigger + panel radius.
 * @cssproperty [--background-color] - Panel background.
 * @cssproperty [--description-color=var(--l-color-text-secondary)] - Color of a rich option's
 *   `.l-select-item-description`. Also read by a native `select.l-select`; set it on the element or any ancestor.
 * @cssproperty [--description-font-size=var(--l-text-xs)] - Font size of a rich option's
 *   `.l-select-item-description`. Also read by a native `select.l-select`.
 *
 * @cssClass .l-select-item-media - Rich option: leading image or icon.
 * @cssClass .l-select-item-text - Rich option: column holding the title and the description.
 * @cssClass .l-select-item-title - Rich option: title, truncated with an ellipsis. Used as the label when the option has no `label`.
 * @cssClass .l-select-item-description - Rich option: secondary line, shown in the listbox only.
 * @cssClass .l-select-item-suffix - Rich option: trailing badge, count or status icon on the title's line. Kept out of the trigger, the chips and the search.
 *
 * @customElement l-select
 */
// oxlint-disable-next-line typescript/no-unsafe-declaration-merging -- typed addEventListener overloads merged below; no uninitialized properties.
export class Select extends LuxenFormAssociatedElement {
  // Rich option markup is copied into the shadow root, out of reach of the
  // global stylesheets: suffixStyles lays out the `.l-select-item-suffix` zone,
  // and `_readItems` adopts the styles of the light-DOM elements (l-badge) the
  // options actually contain. selectItemStyles (row + rich content, shared with
  // the native picker) loads before pickerCoreStyles so the shared disabled-row
  // rule wins over the row's `cursor: pointer`.
  static override styles = [
    hostStyles,
    visuallyHiddenStyles,
    suffixStyles,
    selectItemStyles,
    pickerCoreStyles,
    styles,
  ];

  // Clicking the field's `<label>`, calling `focus()` and `autofocus` reach the
  // trigger, the first focusable element inside, as on a native `<select>`.
  static override shadowRootOptions = {
    ...LuxenFormAssociatedElement.shadowRootOptions,
    delegatesFocus: true,
  };

  private _localize = new LocalizeController(this);
  private readonly _listId = uniqueId('select-list');
  private readonly _richHighlighter = new RichHighlighter();

  private _floating = new PopoverController(this, {
    getTriggerElement: () => this._triggerEl,
    getFloatingElement: () => this._panelEl,
    getArrowElement: () => null,
  });

  private _nav = new ListboxNavController(this, {
    listboxId: this._listId,
    getCount: () => this._filtered.length,
    isDisabled: (i) => this._filtered[i]?.disabled ?? false,
    isOpen: () => this._open,
    open: () => this.show(),
    getOptionElements: () => this.shadowRoot?.querySelectorAll<HTMLElement>('.option'),
    getTitleOf: groupTitleOf,
  });

  // The `<datalist>` is light DOM the consumer owns and rewrites in place;
  // re-read it so the closed trigger tracks the options it was given.
  private _options = new DatalistObserverController(this, () => this._syncItems());

  // A `<label for>` or an `l-form-field` names the host, not the shadow
  // combobox: copy the labels' text onto the trigger and the listbox. A
  // stopgap until Reference Target is Baseline: see FormLabelsController.
  private _labels = new FormLabelsController(this);

  // The page's own empty message: the live region says the same words.
  private _emptyText = new SlotTextController(this, 'empty');

  /** Placeholder shown in the trigger when nothing is selected. */
  @property()
  accessor placeholder = '';

  /**
   * Accessible name of the trigger and its listbox. Leave it empty to take the name from a
   * `<label for>` pointing at the element, a `<label>` wrapping it, or the label of its `l-form-field`;
   * set, it wins over them.
   */
  @property()
  accessor label = '';

  /** Control size. */
  @property({ reflect: true })
  accessor size: SelectSize = 'md';

  /** Show a filter box inside the popover (opt-in, for long lists). */
  @property({ type: Boolean, reflect: true })
  accessor searchable = false;

  /** Show a button to clear the value. */
  @property({ type: Boolean, reflect: true, attribute: 'with-clear' })
  accessor withClear = false;

  /** Panel placement relative to the trigger. */
  @property()
  accessor placement: Placement = 'bottom-start';

  /** Allow selecting multiple values — renders chips and submits one entry per value. */
  @property({ type: Boolean, reflect: true })
  accessor multiple = false;

  /**
   * Options are being fetched: the trigger shows a spinner in place of the chevron, and the open
   * list shows a "Loading" row and is marked `aria-busy`. The options already there stay selectable.
   */
  @property({ type: Boolean, reflect: true })
  accessor loading = false;

  /** Override the option filter. `(item, query) => boolean`. */
  @property({ attribute: false })
  accessor filter: SelectFilter = defaultFilter;

  @state() private accessor _values: string[] = [];
  @state() private accessor _open = false;
  @state() private accessor _query = '';
  @state() private accessor _items: SelectItem[] = [];

  private _defaultValues: string[] = [];

  /** The value was read from the markup on the first connection. */
  private _seeded = false;

  /**
   * Neither the page nor the user has set the value yet: an `<option selected>`
   * that arrives later may still pick it.
   */
  private _pristine = true;

  /** The active option is only the default of a list with nothing chosen: typing may land on it. */
  private _defaultActive = false;

  /** Changes on each opening and closing: only the latest one fires its `after-*` event. */
  private _transition = 0;

  private _typeahead = '';
  private _typeaheadTimer?: ReturnType<typeof setTimeout>;

  /**
   * The selected value, or the array of selected values with `multiple`. The attribute, or the
   * `<option selected>`, gives the initial one.
   */
  @property()
  get value(): string | string[] {
    return this.multiple ? [...this._values] : (this._values[0] ?? '');
  }
  set value(v: string | string[]) {
    this._values = Array.isArray(v) ? [...v] : v ? [v] : [];
    if (this._values.length || this._seeded) this._pristine = false;
    this._syncState();
  }

  /** The name of the trigger and the listbox: `label`, else the associated `<label>` elements. */
  private get _name(): string {
    return this.label || this._labels.text;
  }

  private get _triggerEl() {
    return this.shadowRoot?.querySelector<HTMLElement>('.trigger') ?? null;
  }
  private get _panelEl() {
    return this.shadowRoot?.querySelector<HTMLElement>('.panel') ?? null;
  }
  private get _searchEl() {
    return this.shadowRoot?.querySelector<HTMLInputElement>('.search') ?? null;
  }

  /** What takes the focus while the list is open: the search box, else the list. */
  private get _panelFocusEl() {
    return this._searchEl ?? this._panelEl?.querySelector<HTMLElement>('.listbox') ?? null;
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
    this._readItems();
    // Once only: an element moved in the page keeps its value, and the one a
    // form reset goes back to.
    if (!this._seeded) {
      this._seeded = true;
      this._defaultValues = [...this._values];
      this._seedFromOptions();
    }
    this._syncState();
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    // The browser closes the popover of a removed element: follow it.
    if (this._open) this._resetOpenState();
    clearTimeout(this._typeaheadTimer);
    this._typeahead = '';
    this._clearQuery();
  }

  protected override willUpdate(changed: PropertyValues) {
    if (STATE_PROPERTIES.some((name) => changed.has(name))) this._syncState();
  }

  /** The tags after a removed one glide into its place. */
  private _moves = new MoveAnimation();

  protected override update(changed: PropertyValues) {
    // Not on every update: an arrow key in the list makes one too.
    const tagsChange = this.multiple && changed.has('_values');
    if (tagsChange) this._moves.capture(this.renderRoot.querySelectorAll('[part~="tag"]'));
    super.update(changed);
    if (tagsChange) this._moves.play();
  }

  protected override updated(changed: PropertyValues) {
    // The trigger exists only now, and `multiple` swaps it: anchor the message.
    if (changed.has('required') || changed.has('multiple')) this._updateValidity();
    this._describe(this._triggerEl);
    if (this.disabled && this._open) {
      queueMicrotask(() => {
        if (!this.disabled || !this._open) return;
        this.hide({ focusTrigger: false });
        // A disabled field stays closed, even when a listener cancels `hide`.
        if (this._open) this._close(false);
      });
    }
  }

  /**
   * Pre-select the authored `<option selected>`, as long as nothing else set the
   * value: options may arrive after the element, or be fetched by the page.
   */
  private _seedFromOptions() {
    if (!this._pristine) return;
    const selected = this._items.filter((i) => i.selected).map((i) => i.value);
    if (!selected.length) return;
    this._values = this.multiple ? selected : selected.slice(0, 1).filter(Boolean);
    this._defaultValues = [...this._values];
    this._syncState();
  }

  override formResetCallback() {
    this._values = [...this._defaultValues];
    this._nav.reset();
    super.formResetCallback();
    this._syncState();
    this._clearQuery();
  }

  override formStateRestoreCallback(state: string | FormData) {
    // `multiple` saves one entry per value.
    this.value = state instanceof FormData ? Array.from(state.values(), String) : state;
  }

  // --- Items (read from the light-DOM <datalist>) ---

  private _readItems() {
    this._items = readOptions(this.querySelector('datalist'));
    adoptRichContentStyles(this.shadowRoot, this._items);
  }

  /**
   * Re-read the options after the light DOM changed underneath us. The active
   * option is addressed by position in `_filtered`, so a list that grows or
   * shrinks while the listbox is open would silently move the keyboard
   * selection onto a different row (or off the end, leaving Enter dead).
   * Re-anchor it on the option the user had highlighted, and drop it when that
   * option is gone: Enter must not pick another one. With nothing highlighted
   * (the options just loaded), start as on open.
   */
  private _syncItems() {
    const active = this._open ? this._filtered[this._nav.activeIndex] : undefined;
    this._readItems();
    this._seedFromOptions();
    if (!this._open) return;
    if (active) this._nav.setActive(this._filtered.findIndex((i) => i.value === active.value));
    else this._activateInitial();
  }

  private _itemFor(value: string): SelectItem | undefined {
    return this._items.find((i) => i.value === value);
  }

  /** Whether an option is chosen. An empty value is the option with `value=""`, if any. */
  private _isSelected(item: SelectItem): boolean {
    if (!this.multiple && !item.value) return this._values.length === 0;
    return this._values.includes(item.value);
  }

  private get _filtered(): SelectItem[] {
    return this._items.filter((i) => this.filter(i, this._query));
  }

  // --- Validity ---

  /**
   * Push the selection to the form and to the validity. Called as soon as the
   * value changes, not after the render: a `change` listener reads the form.
   */
  private _syncState() {
    if (!this.multiple) {
      this._internals.setFormValue(this._values[0] ?? '');
    } else if (this.name) {
      const data = new FormData();
      for (const v of this._values) data.append(this.name, v);
      this._internals.setFormValue(data);
    } else {
      // Entries are submitted under their own name, an empty one included.
      this._internals.setFormValue(null);
    }
    this._updateValidity();
  }

  private _updateValidity() {
    // The page's message stays until the page clears it, like on a native field.
    if (this.validity.customError) return;
    if (this.required && this._values.length === 0) {
      this.setValidity(
        { valueMissing: true },
        this._localize.term('selectOption'),
        this._triggerEl ?? undefined,
      );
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
  private _markInteracted = () => {
    if (this.hasInteracted) return;
    this.hasInteracted = true;
    this.requestUpdate();
  };

  // A refused submission shows the error, as on a native field. A silent
  // `checkValidity()` fires the same event and must not.
  private _onInvalid = async (e: Event) => {
    if (await reportsToUser(e, this)) this._markInteracted();
  };

  private _onFocusOut = (e: FocusEvent) => {
    const next = e.relatedTarget as Node | null;
    if (next && this.shadowRoot?.contains(next)) return;
    this._markInteracted();
  };

  // --- Open / close ---

  /** Opens the list of options. Does nothing when the select is disabled or already open, or when a listener cancels the `show` event. */
  show() {
    if (this._open || this.disabled || !this.isConnected) return;
    this._readItems();
    if (!this.dispatchEvent(new ShowEvent())) return;
    this._open = true;
    this._transition++;
    // Still there when the list opens again before it has faded out.
    this._clearQuery();
    this._activateInitial();
    void this.updateComplete.then(() => {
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
      this._panelFocusEl?.focus();
      this._scrollToActive();
      document.addEventListener('pointerdown', this._onDocumentPointerDown, true);
      const transition = ++this._transition;
      void this._afterTransitions(panel).then(() => {
        if (transition === this._transition) this.dispatchEvent(new AfterShowEvent());
      });
    });
  }

  /** Closes the list of options and moves focus back to the trigger, unless called with `{ focusTrigger: false }`. Does nothing when a listener cancels the `hide` event. */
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
      this._clearQuery();
      // A `search` listener may have opened the list again.
      if (transition === this._transition) this.dispatchEvent(new AfterHideEvent());
    });
  }

  private _resetOpenState() {
    this._open = false;
    this._transition++;
    this._nav.reset();
    this._floating.stopPositioning();
    document.removeEventListener('pointerdown', this._onDocumentPointerDown, true);
  }

  /** The panel opens and closes with CSS transitions: resolves once they are over. */
  private async _afterTransitions(panel: HTMLElement | null) {
    await Promise.allSettled(panel?.getAnimations().map((a) => a.finished) ?? []);
  }

  /**
   * Activate the (first) chosen option, so a screen reader announces it on open.
   * With nothing chosen, the first option, as on a native `<select>`; not with a
   * search box, where Enter must not pick what the user has not reached.
   */
  private _activateInitial() {
    const items = this._filtered;
    let index = items.findIndex((i) => !i.disabled && this._isSelected(i));
    this._defaultActive = index < 0;
    if (index < 0 && !this.searchable) index = items.findIndex((i) => !i.disabled);
    this._nav.setActive(index);
  }

  /**
   * Bring the active option into view, one row under the top of the list: the
   * panel may still shrink to the room left on screen. Scrolls the list alone,
   * where `scrollIntoView()` could scroll the page.
   */
  private _scrollToActive() {
    this._scrollToOption('.option[data-active]');
  }

  private _scrollToOption(selector: string) {
    const option = this.shadowRoot?.querySelector<HTMLElement>(selector);
    const list = this.shadowRoot?.querySelector<HTMLElement>('.listbox');
    if (!option || !list) return;
    list.scrollTop = option.offsetTop - list.offsetTop - option.offsetHeight;
  }

  private _onDocumentPointerDown = (e: PointerEvent) => {
    // popover="manual" does not light-dismiss; do it ourselves.
    const path = e.composedPath();
    if (path.includes(this)) return;
    this._markInteracted();
    this.hide({ focusTrigger: false });
  };

  // --- Selection ---

  /** A selection made by the user: update the form, then tell the page. */
  private _setByUser(values: string[]) {
    this._values = values;
    this._pristine = false;
    this._markInteracted();
    this._syncState();
    this.dispatchEvent(new SelectChangeEvent(this.value));
  }

  /** Single: set the value and close. Multiple: toggle the value and stay open. */
  private _select(item: SelectItem) {
    if (item.disabled) return;
    if (this.multiple) {
      this._setByUser(
        this._isSelected(item)
          ? this._values.filter((v) => v !== item.value)
          : [...this._values, item.value],
      );
      return;
    }
    // Picking the current option again closes the list; nothing changed.
    if (!this._isSelected(item)) this._setByUser(item.value ? [item.value] : []);
    this.hide();
  }

  /** Deselect a single value (chip remove, multiple mode). */
  private _removeValue(value: string, chip: HTMLElement) {
    // The button that has the focus goes away with its chip: hand the focus to
    // the next chip, else the previous one, else the trigger.
    if (this.shadowRoot?.activeElement === chip) {
      const sibling = (chip.nextElementSibling ??
        chip.previousElementSibling) as HTMLElement | null;
      const button = sibling?.shadowRoot?.querySelector<HTMLElement>('[part~="remove"]');
      (this._open ? this._panelFocusEl : (button ?? this._triggerEl))?.focus();
    }
    this._setByUser(this._values.filter((v) => v !== value));
  }

  private _clear(e?: Event) {
    e?.stopPropagation();
    (this._open ? this._panelFocusEl : this._triggerEl)?.focus();
    this._setByUser([]);
  }

  // --- Keyboard ---

  private _onTriggerKeyDown = (e: KeyboardEvent) => {
    // A key pressed on a chip's remove button bubbles up to the trigger: leave
    // it to the button, or Enter and Space would open the listbox instead of
    // removing the chip.
    if (e.target !== e.currentTarget) return;
    if (this._open) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      this._nav.keyboard = true;
      this.show();
    } else if (!this.searchable && this._isTypeaheadKey(e)) {
      e.preventDefault();
      this._nav.keyboard = true;
      this.show();
      if (this._open) this._onTypeahead(e.key);
    }
  };

  private _onTriggerClick = () => {
    if (this._open) {
      this.hide();
      return;
    }
    this._nav.keyboard = false;
    this.show();
  };

  // A click on the field's `<label>` lands on the host itself. Safari does not
  // delegate the focus then, so give it to the trigger.
  private _onHostClick = (e: Event) => {
    if (e.composedPath()[0] === this && !this._open) this._triggerEl?.focus();
  };

  // Escape closes the list from anywhere in the element: focus may also be on a
  // chip or on the clear button. Canceled, so a dialog around it stays open.
  private _onKeyDown = (e: KeyboardEvent) => {
    if (e.key !== 'Escape' || !this._open) return;
    e.preventDefault();
    this.hide();
  };

  private _isTypeaheadKey(e: KeyboardEvent): boolean {
    return (
      e.key.length === 1 && e.key !== ' ' && !e.ctrlKey && !e.metaKey && !e.altKey && !e.isComposing
    );
  }

  /**
   * Go to the next option whose label starts with what is being typed. The same
   * letter again moves on to the next match, as on a native `<select>`.
   */
  private _onTypeahead(key: string) {
    clearTimeout(this._typeaheadTimer);
    this._typeaheadTimer = setTimeout(() => (this._typeahead = ''), 500);
    this._typeahead += normalize(key);
    const repeated = [...this._typeahead].every((c) => c === this._typeahead[0]);
    const text = repeated ? this._typeahead[0] : this._typeahead;
    const items = this._filtered;
    // One letter looks past the active option, but not past a default one, nor
    // when there is none.
    const { activeIndex } = this._nav;
    const past = repeated && !this._defaultActive && activeIndex >= 0;
    const from = Math.max(activeIndex, 0) + (past ? 1 : 0);
    this._defaultActive = false;
    for (let n = 0; n < items.length; n++) {
      const index = (from + n) % items.length;
      const item = items[index];
      if (item.disabled || !normalize(item.label).startsWith(text)) continue;
      this._nav.keyboard = true;
      this._nav.setActive(index);
      this.requestUpdate();
      void this.updateComplete.then(() => this._scrollToActive());
      return;
    }
  }

  /** Without a search box, the keys of a native list: Home, End and typing a label. */
  private _onListKeyDown(e: KeyboardEvent): boolean {
    if (e.key === 'Home' || e.key === 'End') {
      this._nav.activeIndex = e.key === 'Home' ? -1 : this._filtered.length;
      this._nav.move(e.key === 'Home' ? 1 : -1);
      this._defaultActive = false;
    } else if (this._isTypeaheadKey(e) || (e.key === ' ' && this._typeahead)) {
      this._onTypeahead(e.key);
    } else {
      return false;
    }
    e.preventDefault();
    return true;
  }

  private _onPanelKeyDown = (e: KeyboardEvent) => {
    if (this._nav.onKeyDown(e)) {
      this._defaultActive = false;
      return;
    }
    if (!this.searchable && this._onListKeyDown(e)) return;
    switch (e.key) {
      // Space selects too when focus is on the listbox (APG listbox). In the
      // search box it stays a character of the query.
      case ' ':
        if (this.searchable) break;
      // falls through
      case 'Enter': {
        e.preventDefault();
        const active = this._filtered[this._nav.activeIndex];
        if (active) this._select(active);
        break;
      }
      case 'Tab':
        // Close once focus has moved on. Hiding the panel first removes the
        // focused element, and Firefox then restarts Tab from the top of the page.
        setTimeout(() => this.hide({ focusTrigger: false }));
        break;
      default:
        break;
    }
  };

  // A press in the panel (an option, "No results", the padding) keeps the focus
  // where it is, or the keyboard would no longer reach the list.
  private _onPanelMouseDown = (e: MouseEvent) => {
    if (e.target !== this._searchEl) e.preventDefault();
  };

  private _onSearchInput = (e: Event) => {
    // Swallow the search field's native `input`: it is composed, so the page and
    // an `l-form-field` would take the query for a change of the value. They get
    // a typed `search` instead. Capture-phase listeners run before this handler
    // and still see the native event.
    e.stopPropagation();
    this._query = (e.target as HTMLInputElement).value;
    this._nav.reset();
    this.dispatchEvent(
      new SelectSearchEvent(this._query, e instanceof InputEvent && e.isComposing),
    );
    void this._scrollToResults();
  };

  /**
   * The former scroll position means nothing in another list: show the first
   * results, or the chosen option again once the search box is emptied.
   */
  private async _scrollToResults() {
    await this.updateComplete;
    const list = this.shadowRoot?.querySelector('.listbox');
    if (!list || !this._open) return;
    list.scrollTop = 0;
    if (!this._query) this._scrollToOption('.option[data-current]');
  }

  /**
   * Empty the search, and tell a page that searches on its server: its options
   * are still the results of the former query. A listener may open or close the
   * list.
   */
  private _clearQuery() {
    if (!this._query) return;
    this._query = '';
    this.dispatchEvent(new SelectSearchEvent(''));
  }

  // --- Render ---

  private _renderSingleValue() {
    // No value: an `<option value="">` ("All countries") is shown as chosen,
    // unless it is blank. Disabled ("Choose…"), it only stands for a placeholder.
    const selected = this._itemFor(this._values[0] ?? '');
    if (!selected || (!selected.value && (!selected.label.trim() || selected.disabled))) {
      const text = selected?.label.trim() || this.placeholder;
      return html`<span class="value-text placeholder">${text}</span>`;
    }
    return selected.html
      ? html`${unsafeHTML(selected.html)}`
      : html`<span class="value-text">${selected.label}</span>`;
  }

  private _renderChips() {
    if (this._values.length === 0) {
      return html`<span class="value-text placeholder">${this.placeholder}</span>`;
    }
    // The chip tag is the renameable `l-tag`; it's a Shadow-DOM element so its
    // remove button renders correctly inside this element's shadow root.
    const chip = unsafeStatic(tagName('tag'));
    // Keyed: a chip keeps its own remove button when another one goes away.
    return repeat(
      this._values,
      (value) => value,
      (value) => staticHtml`<${chip}
        size="sm"
        removable
        part="tag"
        ?disabled=${this.disabled}
        @remove=${(e: Event) => {
          e.preventDefault();
          this._removeValue(value, e.currentTarget as HTMLElement);
        }}
        @click=${(e: Event) => e.stopPropagation()}
        >${this._itemFor(value)?.label ?? value}</${chip}
      >`,
    );
  }

  /** Decorative: the "Loading" text and the live region carry the state. */
  private _renderSpinner() {
    const spinner = staticTag('spinner');
    return staticHtml`<${spinner} aria-hidden="true"></${spinner}>`;
  }

  private _renderTrigger(invalid: boolean) {
    const inner = html`
      <span
        class="value"
        part="value"
        >${this.multiple ? this._renderChips() : this._renderSingleValue()}</span
      >
      <span
        class="chevron"
        part="chevron"
        aria-hidden="true"
        >${this.loading ? this._renderSpinner() : nothing}</span
      >
    `;
    // Both modes expose role="combobox" (APG select-only combobox). A combobox
    // doesn't take its name from its content, so `label` (or the associated
    // `<label>`) stays the accessible name while the shown value is announced
    // as the value. A plain button would let `aria-label` hide the chosen value
    // from screen readers (WCAG 2.5.3).
    // Multiple mode uses a focusable div so the chips' remove buttons are valid
    // interactive children — a <button> trigger can't nest them.
    return this.multiple
      ? html`<div
          class="trigger"
          part="trigger"
          role="combobox"
          tabindex=${this.disabled ? -1 : 0}
          aria-disabled=${this.disabled ? 'true' : nothing}
          aria-haspopup="listbox"
          aria-expanded=${this._open ? 'true' : 'false'}
          aria-controls=${this._listId}
          aria-label=${this._name || nothing}
          aria-required=${this.required ? 'true' : nothing}
          aria-invalid=${invalid ? 'true' : nothing}
          @click=${this._onTriggerClick}
          @keydown=${this._onTriggerKeyDown}
        >
          ${inner}
        </div>`
      : html`<button
          class="trigger"
          part="trigger"
          type="button"
          role="combobox"
          ?disabled=${this.disabled}
          aria-haspopup="listbox"
          aria-expanded=${this._open ? 'true' : 'false'}
          aria-controls=${this._listId}
          aria-label=${this._name || nothing}
          aria-required=${this.required ? 'true' : nothing}
          aria-invalid=${invalid ? 'true' : nothing}
          @click=${this._onTriggerClick}
          @keydown=${this._onTriggerKeyDown}
        >
          ${inner}
        </button>`;
  }

  override render() {
    const filtered = this._filtered;
    const activeId = this._nav.activeDescendant;
    const activeIndex = this._nav.activeIndex;
    // A disabled field is not validated.
    const invalid =
      !this.disabled && (this._flaggedInvalid || (this.hasInteracted && !this.validity.valid));
    const hasValue = this._values.length > 0;
    // While loading, an empty list is not yet a "no results": announce the
    // fetch instead, then the count once the options arrive.
    const status = !this._open
      ? ''
      : this.loading
        ? this._localize.term('loading')
        : filtered.length === 0
          ? this._emptyText.text || this._localize.term('noResults')
          : this._localize.term('resultCount', filtered.length);

    return html`
      <div
        class="base"
        part="select"
        @keydown=${this._onKeyDown}
        @focusout=${this._onFocusOut}
      >
        ${this._renderTrigger(invalid)}
        ${
          this.withClear && hasValue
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
          popover="manual"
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
                    .value=${live(this._query)}
                    .placeholder=${this._localize.term('search') ?? ''}
                    aria-label=${this._localize.term('search') ?? nothing}
                    aria-controls=${this._listId}
                    aria-activedescendant=${activeId ?? nothing}
                    @input=${this._onSearchInput}
                  />
                </div>`
              : nothing
          }

          <ul
            class="listbox"
            part="listbox"
            role="listbox"
            id=${this._listId}
            tabindex=${this.searchable ? nothing : '0'}
            aria-label=${this._name || (this._localize.term('options') ?? nothing)}
            aria-multiselectable=${this.multiple ? 'true' : nothing}
            aria-busy=${this.loading ? 'true' : nothing}
            aria-activedescendant=${!this.searchable ? (activeId ?? nothing) : nothing}
            data-nav=${this._nav.keyboard ? 'keyboard' : 'pointer'}
            ?data-divided=${!this._query}
            @pointermove=${this._nav.onPointerMove}
            @pointerleave=${this._nav.onPointerLeave}
          >
            ${renderOptionGroups(
              filtered,
              (item, i) =>
                html`<li
                  class="option"
                  part="option"
                  id=${this._nav.optionId(i)}
                  role="option"
                  aria-selected=${this._isSelected(item) ? 'true' : 'false'}
                  aria-disabled=${item.disabled ? 'true' : nothing}
                  data-active=${i === activeIndex ? '' : nothing}
                  data-current=${this._isSelected(item) ? '' : nothing}
                  @click=${() => this._select(item)}
                >
                  ${
                    item.html
                      ? unsafeHTML(this._richHighlighter.highlight(item.html, this._query))
                      : html`<span class="option-label"
                          >${highlightText(item.label, this._query)}</span
                        >`
                  }
                </li>`,
            )}
          </ul>
          ${
            this.loading
              ? html`<div
                  class="loading"
                  part="loading"
                >
                  ${this._renderSpinner()} ${this._localize.term('loading')}
                </div>`
              : filtered.length === 0
                ? html`<div
                    class="empty"
                    part="empty"
                  >
                    <slot name="empty">${this._localize.term('noResults')}</slot>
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

// Typed addEventListener: `change` collides with lib.dom, and these overloads hide
// the global entry of `search`.
export interface Select {
  addEventListener<K extends keyof SelectEventMap>(
    type: K,
    listener: (this: Select, ev: SelectEventMap[K]) => void,
    options?: boolean | AddEventListenerOptions,
  ): void;
  addEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject,
    options?: boolean | AddEventListenerOptions,
  ): void;
  removeEventListener<K extends keyof SelectEventMap>(
    type: K,
    listener: (this: Select, ev: SelectEventMap[K]) => void,
    options?: boolean | EventListenerOptions,
  ): void;
  removeEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject,
    options?: boolean | EventListenerOptions,
  ): void;
}
