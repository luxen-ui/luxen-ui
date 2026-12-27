import { html, nothing, unsafeCSS } from 'lit';
import type { PropertyValues, TemplateResult } from 'lit';
import { html as staticHtml } from 'lit/static-html.js';
import { property, state } from 'lit/decorators.js';
import { unsafeHTML } from 'lit/directives/unsafe-html.js';
import type { Placement } from '../../shared/placement.js';
import { LuxenFormAssociatedElement } from '../../shared/luxen-form-associated-element.js';
import { PopoverController } from '../../shared/controllers/popover.js';
import { ListboxNavController } from '../../shared/controllers/listbox-nav.js';
import { DatalistObserverController } from '../../shared/controllers/datalist-observer.js';
import { FormLabelsController } from '../../shared/controllers/form-labels.js';
import { SlotTextController } from '../../shared/controllers/slot-text.js';
import { LocalizeController } from '../../shared/localize.js';
import { RichHighlighter, highlightText, normalize } from '../../shared/highlight.js';
import { cls, uniqueId } from '../../registry.js';
import { staticTag } from '../../static-tag.js';
import { ShowEvent } from '../../events/show.js';
import { HideEvent } from '../../events/hide.js';
import { groupTitleOf, readOptions, renderOptionGroups } from '../../shared/datalist-options.js';
import type { OptionItem } from '../../shared/datalist-options.js';
import { adoptRichContentStyles } from '../../shared/rich-option.js';
import hostStyles from '../../shared/styles/host.styles.js';
import visuallyHiddenStyles from '../../shared/styles/visually-hidden.styles.js';
import suffixStyles from '../../shared/styles/select-item-suffix.styles.js';
import pickerCoreStyles from '../../shared/styles/picker-core.styles.js';
import rawStyles from './combobox.shadow.css?inline';
// Registers the spinner shown while `loading`.
import '../spinner/index.js';
import { ComboboxChangeEvent, ComboboxInputEvent } from './events.js';
export { ComboboxChangeEvent, ComboboxInputEvent } from './events.js';

const styles = unsafeCSS(rawStyles);

export type { Placement };

export type ComboboxSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

/** A single option read from the `<datalist>`. */
export type ComboboxItem = OptionItem;

/** Default filter: accent/case-insensitive, every space-separated keyword must match. */
export type ComboboxFilter = (item: ComboboxItem, query: string) => boolean;

const defaultFilter: ComboboxFilter = (item, query) => {
  if (!query) return true;
  const label = normalize(item.label);
  return normalize(query)
    .split(/\s+/)
    .filter(Boolean)
    .every((kw) => label.includes(kw));
};

interface ComboboxEventMap {
  change: ComboboxChangeEvent;
  input: ComboboxInputEvent;
}

/**
 * A text input paired with a filterable list of options (the ARIA combobox
 * pattern). Options are authored as a native `<datalist>` of `<option>`, in
 * titled groups with `<optgroup>` — the same authoring surface as `l-select`.
 * Form-associated.
 *
 * @summary Picks an option by typing to narrow its list.
 *
 * @example
 * ```html
 * <l-combobox label="Country" name="country" placeholder="Search…">
 *   <datalist>
 *     <option value="us">United States</option>
 *     <option value="fr">France</option>
 *   </datalist>
 * </l-combobox>
 * ```
 *
 * @event change - Fired when the user changes the value: an option is selected, the field is cleared, or with `allow-custom` typed text is committed (Enter, or leaving the field). Not fired when the value stays the same. Bubbles. Not cancelable. Properties: `value: string`.
 * @event input - Fired as the user types, and when they clear the text. Bubbles. Not cancelable. Properties: `value: string` (the query), `isComposing: boolean` (text still being composed, IME).
 * @event show - Fired before the list opens. Cancelable.
 * @event hide - Fired before the list closes. Cancelable.
 *
 * @slot prefix - An icon or short text before the input.
 * @slot empty - Shown when the list has no option to show. Defaults to a localized "No results". Text only: the focus stays in the input, so a link or a button there is out of reach of the keyboard.
 *
 * @csspart combobox - The host wrapper.
 * @csspart control - The input control row (input + clear + chevron).
 * @csspart input - The text input.
 * @csspart clear - The clear button.
 * @csspart chevron - The chevron that opens and closes the list.
 * @csspart panel - The floating popover panel.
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
 * @cssproperty [--border-radius] - Control + panel radius.
 * @cssproperty [--background-color] - Panel background.
 * @cssproperty [--description-color=var(--l-color-text-secondary)] - Color of a rich option's
 *   `.l-select-item-description`. Set it on the element or any ancestor.
 * @cssproperty [--description-font-size=var(--l-text-xs)] - Font size of a rich option's
 *   `.l-select-item-description`.
 *
 * @cssClass .l-select-item-media - Rich option: leading image or icon.
 * @cssClass .l-select-item-text - Rich option: column holding the title and the description.
 * @cssClass .l-select-item-title - Rich option: title, truncated with an ellipsis. Used as the label when the option has no `label`.
 * @cssClass .l-select-item-description - Rich option: secondary line, shown in the listbox only.
 * @cssClass .l-select-item-suffix - Rich option: trailing badge, count or status icon on the title's line. Kept out of the input and the filter.
 *
 * @customElement l-combobox
 */
// oxlint-disable-next-line typescript/no-unsafe-declaration-merging -- typed addEventListener overloads merged below; no uninitialized properties.
export class Combobox extends LuxenFormAssociatedElement {
  // Rich option markup is copied into the shadow root, out of reach of the
  // global stylesheets: suffixStyles lays out the `.l-select-item-suffix` zone,
  // and `_readItems` adopts the styles of the light-DOM elements (l-badge) the
  // options actually contain.
  static override styles = [
    hostStyles,
    visuallyHiddenStyles,
    suffixStyles,
    pickerCoreStyles,
    styles,
  ];

  private _localize = new LocalizeController(this);
  private readonly _listId = uniqueId('combobox-list');
  private readonly _richHighlighter = new RichHighlighter();

  private _floating = new PopoverController(this, {
    getTriggerElement: () => this._controlEl,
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
  // re-read it so the input tracks the options it was given.
  private _options = new DatalistObserverController(this, () => this._syncItems());

  // A `<label for>` or an `l-form-field` names the host, not the shadow input:
  // copy the labels' text onto the input and the listbox. A stopgap until
  // Reference Target is Baseline: see FormLabelsController.
  private _labels = new FormLabelsController(this);

  // The page's own empty message: the live region says the same words.
  private _emptyText = new SlotTextController(this, 'empty');

  /**
   * Selected value: the chosen option's `value`, or the typed text with `allow-custom`. Without it,
   * an `<option selected>` sets the initial value.
   */
  @property({ reflect: true })
  accessor value = '';

  /** Placeholder text in the input. */
  @property()
  accessor placeholder = '';

  /**
   * Accessible name of the input and its listbox. Leave it empty to take the name from a
   * `<label for>` pointing at the element, a `<label>` wrapping it, or the label of its `l-form-field`;
   * set, it wins over them.
   */
  @property()
  accessor label = '';

  /** Control size. */
  @property({ reflect: true })
  accessor size: ComboboxSize = 'md';

  /** Show a button to clear the value. */
  @property({ type: Boolean, reflect: true, attribute: 'with-clear' })
  accessor withClear = false;

  /**
   * Accept a typed value that matches no option. Enter or leaving the field
   * commits the text, without its surrounding spaces; text naming an option
   * (case and accents aside) selects that option.
   */
  @property({ type: Boolean, reflect: true, attribute: 'allow-custom' })
  accessor allowCustom = false;

  /**
   * As the user types, the first match becomes the active option: Enter selects it, with no arrow
   * key first. Leaving the field does not. No effect with `allow-custom`, where Enter keeps the
   * typed text. With `no-filter`, it waits for the results: new options, or the end of `loading`.
   */
  @property({ type: Boolean, reflect: true, attribute: 'auto-select' })
  accessor autoSelect = false;

  /**
   * Options are being fetched: a spinner takes the place of the chevron, and the open list shows a
   * "Loading" row and is marked `aria-busy`. The options already there stay selectable.
   */
  @property({ type: Boolean, reflect: true })
  accessor loading = false;

  /** Nothing is filtered: every option of the `<datalist>` is shown, for a server that filters. */
  @property({ type: Boolean, reflect: true, attribute: 'no-filter' })
  accessor noFilter = false;

  /** Don't mark the part of each option that matches the typed text. */
  @property({ type: Boolean, reflect: true, attribute: 'no-highlight' })
  accessor noHighlight = false;

  /** Panel placement relative to the control. */
  @property()
  accessor placement: Placement = 'bottom-start';

  /** Override the option filter. `(item, query) => boolean`. Setting it filters the list again. */
  @property({ attribute: false })
  accessor filter: ComboboxFilter = defaultFilter;

  @state() private accessor _open = false;
  @state() private accessor _query = '';
  /** The last query, for the list to keep its results while it fades out. `null` once closed. */
  @state() private accessor _closingQuery: string | null = null;
  /** Changes on each opening and closing: only the latest one ends the fade-out. */
  private _transition = 0;
  @state() private accessor _items: ComboboxItem[] = [];

  /**
   * The user edited the text since it last showed the value. Blur commits only
   * then: comparing the text with the value's label is not enough, as the label
   * can change under an untouched input (options rewritten or reloaded).
   */
  private _edited = false;

  /**
   * The label last shown for `value`: a search that replaces the options may
   * drop the chosen one, and the input must go on naming it.
   */
  private _known: { value: string; label: string } | null = null;

  /** Whether an `<option selected>` may still set the initial value. */
  private _seedable = true;

  /** With `no-filter`, the options are still those of the previous search. */
  private _outdated = false;

  /** The press under way is to select the whole text, once it ends in a click. */
  private _selectOnClick = false;

  /** Message set with `setCustomValidity()`, kept until it is cleared, as on a native field. */
  private _customError = '';

  /** The name of the input and the listbox: `label`, else the associated `<label>` elements. */
  private get _name(): string {
    return this.label || this._labels.text;
  }

  private get _controlEl() {
    return this.shadowRoot?.querySelector<HTMLElement>('.control') ?? null;
  }
  private get _panelEl() {
    return this.shadowRoot?.querySelector<HTMLElement>('.panel') ?? null;
  }
  private get _inputEl() {
    return this.shadowRoot?.querySelector<HTMLInputElement>('.input') ?? null;
  }

  override get validationTarget() {
    return this._inputEl ?? undefined;
  }

  override connectedCallback() {
    super.connectedCallback();
    // First connection only: moved in the page, the element would otherwise
    // take its current value as the one a form reset restores.
    if (!this.hasUpdated) this._defaultFormValue = this.value;
    if (this.value) this._seedable = false;
    // Sync rather than plain-read: the observer is disconnected while detached,
    // so options may have been re-labelled behind our back and the input — which
    // holds its own text, not a render of `_items` — would stay on the old one.
    this._syncItems();
    this._syncFormValue(this.value);
    this.addEventListener('click', this._onHostClick);
    this.addEventListener('invalid', this._onInvalid);
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this.removeEventListener('click', this._onHostClick);
    this.removeEventListener('invalid', this._onInvalid);
    // The browser closes the popover of a removed element: follow it, or the
    // element comes back believing its list is open.
    if (this._open) this._close();
  }

  override willUpdate(changed: PropertyValues<this>) {
    if (changed.has('value') && this.value) this._seedable = false;
    // The results are in, even when they are the same options as before. Read
    // them now: the observer may only report them after this update.
    if (changed.get('loading') && !this.loading) this._syncItems();
    if (!this._open) return;
    if (this.disabled) this._close();
    else if (changed.has('filter') || changed.has('noFilter')) this._reanchorActive(changed);
    else if (changed.has('value') && !this._edited) this._activateSelected();
  }

  /**
   * Keep the active option when the filter changes, if the new one still lets it
   * through: a filter written inline is a new function at each render of the page.
   */
  private _reanchorActive(changed: PropertyValues<this>) {
    const filter = changed.get('filter') ?? this.filter;
    const noFilter = changed.get('noFilter') ?? this.noFilter;
    const before = noFilter ? this._items : this._items.filter((i) => filter(i, this._query));
    const active = before[this._nav.activeIndex];
    this._nav.setActive(active ? this._filtered.indexOf(active) : -1);
    this._activateFirstMatch();
  }

  override updated(changed: PropertyValues<this>) {
    if (changed.has('value')) {
      this._syncFormValue(this.value);
      if (!this._open || !this._edited) this._resetDisplay();
    }
    if (changed.has('value') || changed.has('required')) this._updateValidity();
    this._describe(this._inputEl);
  }

  override formResetCallback() {
    this.value = this._defaultFormValue;
    this._query = '';
    this._nav.reset();
    super.formResetCallback();
    this._resetDisplay();
    this.requestUpdate();
  }

  override formStateRestoreCallback(state: string) {
    this.value = state;
    this._syncFormValue(state);
  }

  /** Focuses the input, without opening the list. The label of a selected option is selected as text, as with Tab. */
  override focus(options?: FocusOptions) {
    const wasFocused = this._focused;
    this._inputEl?.focus(options);
    if (!wasFocused && this._focused) this._selectLabel();
  }

  private get _focused(): boolean {
    const input = this._inputEl;
    return input !== null && this.shadowRoot?.activeElement === input;
  }

  /**
   * Select the whole text while it is the label of the value, so that typing
   * searches again instead of adding to it. Not with `allow-custom`, where the
   * text is itself a value to correct.
   */
  private _selectLabel() {
    if (this.value && !this._edited && !this.allowCustom) this._inputEl?.select();
  }

  /** A click on its `<label>` reaches the element itself: focus the input, as for a native field. */
  private _onHostClick = (e: Event) => {
    if (e.composedPath()[0] === this) this.focus();
  };

  /**
   * A form that refused to submit it shows the field as invalid. `checkValidity()`
   * does too, unlike with `:user-invalid`: it fires the same `invalid` event as a
   * submit, with nothing to tell them apart. `validity` reads the state silently.
   */
  private _onInvalid = () => {
    this.hasInteracted = true;
    this.requestUpdate();
  };

  // --- Items (read from the light-DOM <datalist>) ---

  private _readItems() {
    this._items = readOptions(this.querySelector('datalist'));
    adoptRichContentStyles(this.shadowRoot, this._items);
  }

  /**
   * Re-read the options after the light DOM changed underneath us.
   *
   * The input carries its own text rather than a render of `_items`, so it has
   * to be refreshed by hand — but only when it is still showing the label we put
   * there. Anything else in it is the user's (a query typed while the panel
   * stayed closed, because a consumer vetoed `show`) and must survive. A closed
   * panel is not on its own proof that nobody is typing.
   *
   * Open, the input is theirs by definition; what needs care there is the active
   * option, addressed by position in `_filtered` — re-anchor it on the option the
   * user had highlighted, or a list that grows or shrinks commits a different one.
   */
  private _syncItems() {
    const active = this._open ? this._filtered[this._nav.activeIndex] : undefined;
    const displayed = this._inputEl?.value;
    const untouched = displayed === undefined || displayed === this._labelForValue(this.value);
    this._readItems();
    if (!this.loading) this._outdated = false;
    this._seedFromSelected();
    if (!this._open) {
      if (untouched) this._resetDisplay();
      return;
    }
    this._nav.setActive(active ? this._filtered.findIndex((i) => i.value === active.value) : -1);
    this._activateFirstMatch();
  }

  /**
   * Take the initial value from `<option selected>`, as `l-select` does, unless
   * a value was set or the user has acted. Options parsed or rendered after the
   * element connected still count.
   */
  private _seedFromSelected() {
    if (!this._seedable || this.value) return;
    const selected = this._items.find((i) => i.selected);
    if (!selected) return;
    this.value = selected.value;
    this._defaultFormValue = selected.value;
  }

  private _labelForValue(value: string): string {
    const label = this._items.find((i) => i.value === value)?.label;
    if (label !== undefined) {
      this._known = { value, label };
      return label;
    }
    if (this._known?.value === value) return this._known.label;
    return this.allowCustom ? value : '';
  }

  private get _filtered(): ComboboxItem[] {
    if (this.noFilter) return this._items;
    return this._items.filter((i) => this.filter(i, this._shownQuery));
  }

  /** The query the list shows the results of. */
  private get _shownQuery(): string {
    return this._closingQuery ?? this._query;
  }

  private _resetDisplay() {
    const input = this._inputEl;
    if (input) input.value = this._labelForValue(this.value);
    this._edited = false;
  }

  // --- Validity ---

  private _updateValidity() {
    const valueMissing = this.required && !this.value;
    if (!valueMissing && !this._customError) {
      this.setValidity({});
      return;
    }
    this.setValidity(
      { valueMissing, customError: !!this._customError },
      this._customError || this._localize.term('selectOption'),
    );
  }

  /** Set a custom validity message. Pass `''` to clear. */
  override setCustomValidity(message: string): void {
    this._customError = message;
    this._updateValidity();
    this.requestUpdate();
  }

  // --- Open / close ---

  /** Opens the list of options. Does nothing when the combobox is disabled or already open, or when a listener cancels the `show` event. */
  show() {
    if (this._open || this.disabled) return;
    this._readItems();
    if (!this.dispatchEvent(new ShowEvent())) return;
    this._open = true;
    this._transition++;
    this._closingQuery = null;
    // Pre-activate the chosen option so a screen reader announces the current
    // selection when the list opens (only when not actively filtering, nor
    // when the user has just emptied the text).
    if (!this._query && !this._edited) this._activateSelected();
    else this._activateFirstMatch();
    document.addEventListener('pointerdown', this._onDocumentPointerDown, true);
    void this.updateComplete.then(() => {
      const panel = this._panelEl;
      // Closed again, or removed, in the meantime.
      if (!this._open || !panel || panel.matches(':popover-open')) return;
      panel.showPopover();
      this._floating.startPositioning({
        placement: this.placement,
        distance: 4,
        minWidth: 'trigger',
        fitViewport: true,
      });
      this._scrollToActive();
      // Once more when the panel took its final height.
      setTimeout(() => this._scrollToActive());
    });
  }

  /** Closes the list of options and puts the input back to the selected option's label. Does nothing when a listener cancels the `hide` event. */
  hide() {
    if (!this._open) return;
    if (!this.dispatchEvent(new HideEvent())) return;
    this._close();
  }

  /** Close without asking: the element was disabled or removed, or `hide` was let through. */
  private _close() {
    this._open = false;
    // The input goes back to the value's label: a query left behind would
    // filter the next opening by text that is no longer there.
    this._closingQuery = this._query;
    this._query = '';
    this._nav.reset();
    this._nav.keyboard = false;
    const panel = this._panelEl;
    if (panel?.matches(':popover-open')) panel.hidePopover();
    this._floating.stopPositioning();
    document.removeEventListener('pointerdown', this._onDocumentPointerDown, true);
    this._resetDisplay();
    const transition = ++this._transition;
    void Promise.allSettled(panel?.getAnimations().map((a) => a.finished) ?? []).then(() => {
      if (transition === this._transition) this._closingQuery = null;
    });
  }

  /**
   * An outside press closes a list opened by script while the input is not
   * focused. With focus, leaving the input does it, after committing the text.
   */
  private _onDocumentPointerDown = (e: PointerEvent) => {
    if (this.shadowRoot?.activeElement || e.composedPath().includes(this)) return;
    this.hide();
  };

  /** Make the chosen option the active one, or none when it is not in the list. */
  private _activateSelected() {
    this._nav.setActive(
      this.value ? this._filtered.findIndex((i) => i.value === this.value && !i.disabled) : -1,
    );
  }

  /**
   * With `auto-select`, make the first match the active option, unless one is
   * already. The list still counts as driven by the pointer (`_nav.keyboard`):
   * Tab commits only what the arrow keys reached.
   */
  private _activateFirstMatch() {
    if (!this.autoSelect || this.allowCustom || !this._open || this._nav.activeIndex >= 0) return;
    if (this._outdated || !this._query.trim()) return;
    this._nav.setActive(this._filtered.findIndex((i) => !i.disabled));
    void this.updateComplete.then(() => this._scrollToActive());
  }

  /** Once the mouse leaves the list, Enter goes back to the first match. */
  private _onListPointerLeave = (e: PointerEvent) => {
    this._nav.onPointerLeave(e);
    this._activateFirstMatch();
  };

  /** Scroll the list, and only the list, to the active option. */
  private _scrollToActive() {
    const row = this.shadowRoot?.querySelector<HTMLElement>('.option[aria-selected="true"]');
    const list = this.shadowRoot?.querySelector<HTMLElement>('.listbox');
    if (!row || !list) return;
    const top = (groupTitleOf(row) ?? row).offsetTop - list.offsetTop;
    const bottom = row.offsetTop - list.offsetTop + row.offsetHeight;
    if (top < list.scrollTop) list.scrollTop = top;
    else if (bottom > list.scrollTop + list.clientHeight)
      list.scrollTop = bottom - list.clientHeight;
  }

  // --- Selection ---

  /**
   * Take `value` as chosen by the user and close the list. `change` fires only
   * when the value changes, as on a native field.
   */
  private _setValue(value: string, label = value) {
    const changed = value !== this.value;
    this.value = value;
    this._known = { value, label };
    this._edited = false;
    this._seedable = false;
    this.hasInteracted = true;
    const input = this._inputEl;
    if (input) input.value = label;
    this._syncFormValue(value);
    this._updateValidity();
    if (changed) this.dispatchEvent(new ComboboxChangeEvent(value));
    this.hide();
    // After `hide()`, which keeps the results for the fade-out. A list that a
    // listener keeps open shows every option again.
    this._query = '';
  }

  private _commit(item: ComboboxItem) {
    if (!item.disabled) this._setValue(item.value, item.label);
  }

  /** Enter: the active option, else the text as it stands. Untouched text has nothing to commit: just close. */
  private _commitActiveOrText() {
    const active = this._filtered[this._nav.activeIndex];
    if (active) this._commit(active);
    else if (this._edited) this._commitText();
    else this.hide();
  }

  /**
   * The option the text names: the same label, else the same label once case,
   * accents and surrounding spaces are set aside — what the filter shows as a
   * match must not become a custom value.
   */
  private _optionForText(text: string): ComboboxItem | undefined {
    const wanted = text.trim();
    const folded = normalize(wanted);
    return (
      this._items.find((i) => i.label === wanted) ??
      this._items.find((i) => normalize(i.label) === folded)
    );
  }

  /**
   * Commit the text the user edited. Shared by Enter and blur, so both resolve
   * the same text to the same value: emptied, it clears the value; with
   * `allow-custom`, it selects the option it names, else becomes the value.
   * The text of a disabled option commits nothing. Returns whether the text was
   * dealt with, and the list asked to close.
   */
  private _commitText(): boolean {
    if (!this._edited) return false;
    const text = this._inputEl?.value.trim() ?? '';
    if (!text) {
      this._setValue('');
      return true;
    }
    if (!this.allowCustom) return false;
    const match = this._optionForText(text);
    if (match?.disabled) {
      this.hide();
      this._resetDisplay();
    } else if (match) this._commit(match);
    else if (text === this.value) this._setValue(text, this._labelForValue(text));
    else this._setValue(text);
    return true;
  }

  private _clear() {
    const hadText = Boolean(this._inputEl?.value);
    const hadValue = Boolean(this.value);
    this.value = '';
    this._query = '';
    this._edited = false;
    this._seedable = false;
    this._nav.reset();
    if (this._inputEl) this._inputEl.value = '';
    this._syncFormValue('');
    this._updateValidity();
    // Emptying the text is an edit by the user, like the clear button of a
    // native search field: a host following the query through `input` must see
    // it go back to ''. `input` comes before `change`, as on the platform.
    if (hadText) this.dispatchEvent(new ComboboxInputEvent(''));
    if (hadValue) this.dispatchEvent(new ComboboxChangeEvent(''));
    this._inputEl?.focus();
    void this._scrollToTop();
  }

  // --- Keyboard (navigation delegated to ListboxNavController) ---

  private _onKeyDown = (e: KeyboardEvent) => {
    // The key belongs to the IME: Enter accepts its text, the arrows move in
    // its own list.
    if (e.isComposing) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      this._onArrow(e);
      return;
    }
    switch (e.key) {
      case 'Enter':
        if (this._open) {
          e.preventDefault();
          this._commitActiveOrText();
        }
        break;
      case 'Escape':
        if (!this._open && !this.value && !this._inputEl?.value) break;
        // Used here: an enclosing dialog, drawer or popover stays open.
        e.preventDefault();
        e.stopPropagation();
        if (this._open) this.hide();
        else this._clear();
        break;
      case 'Tab':
        // An option the arrow keys reached, not one the mouse rests on.
        if (this._open && this._nav.keyboard && this._nav.activeIndex >= 0)
          this._commitActiveOrText();
        break;
      default:
        break;
    }
  };

  /**
   * Arrow Up/Down move `aria-activedescendant`. Home/End, and an arrow with
   * Shift, Ctrl or ⌘, are left to the text cursor (APG editable combobox).
   */
  private _onArrow(e: KeyboardEvent) {
    if (e.shiftKey || e.ctrlKey || e.metaKey) return;
    if (e.altKey) {
      // Like a native select: Alt+Down opens the list, Alt+Up closes it.
      e.preventDefault();
      if (e.key === 'ArrowDown') this.show();
      // Closing puts the value's label back: keep the typed text first, as leaving the field does.
      else if (this._open && !this._commitText()) this.hide();
      return;
    }
    if (!this._open) {
      // Open on the chosen option when there is one, else on the first or last.
      this.show();
      if (!this._open) {
        e.preventDefault();
        return;
      }
      if (this._nav.activeIndex >= 0) {
        e.preventDefault();
        this._nav.keyboard = true;
        this.requestUpdate();
        return;
      }
      if (e.key === 'ArrowUp') this._nav.activeIndex = this._filtered.length;
    }
    this._nav.onKeyDown(e);
  }

  private _onInput = (e: Event) => {
    // Swallow the inner <input>'s native `input`: it is composed, so it would
    // reach bubble-phase listeners on the host and its ancestors (retargeted,
    // without `value`) right after our own ComboboxInputEvent. They get a
    // single, typed `input`. Capture-phase listeners run before this handler
    // and still see the native event first.
    e.stopPropagation();
    this._query = (e.target as HTMLInputElement).value;
    this._edited = true;
    this._seedable = false;
    this._nav.keyboard = false;
    this._nav.reset();
    this._outdated = this.noFilter;
    if (this._open) this._activateFirstMatch();
    else this.show();
    this.dispatchEvent(
      new ComboboxInputEvent(this._query, e instanceof InputEvent && e.isComposing),
    );
    void this._scrollToTop();
  };

  /** Once the text changes: the former scroll position means nothing in another list. */
  private async _scrollToTop() {
    await this.updateComplete;
    this.shadowRoot?.querySelector('.listbox')?.scrollTo({ top: 0, behavior: 'instant' });
    // The first match of `auto-select` may sit further down, after disabled options.
    this._scrollToActive();
  }

  private _onControlPointerDown = (e: PointerEvent) => {
    this._selectOnClick = false;
    // A right-click asks for the context menu (paste), not for the list.
    if (e.button !== 0) return;
    // Toggle on clicking the control chrome (not while typing).
    if ((e.target as HTMLElement).closest('.clear-button')) {
      // Keep focus in the input. Where a click does not focus a button (Safari),
      // the input would blur first, and blur commits the text being cleared.
      e.preventDefault();
      return;
    }
    // A click on the chrome (chevron, padding, prefix) focuses the input, like a
    // native select. Otherwise focus stays on the page, the input never sees a
    // focusout, and an outside click or Tab can no longer close the list.
    if (e.target !== this._inputEl) {
      e.preventDefault();
      this.focus();
    }
    // The chevron toggles, like a native select's arrow: it closes an open list.
    // Anywhere else on the control only opens it, so clicking into the text to
    // move the caret never dismisses the suggestions.
    const onText = e.target === this._inputEl;
    if (this._open) {
      this._selectOnClick = onText && !this._focused;
      if ((e.target as HTMLElement).closest('.chevron')) this.hide();
      return;
    }
    const wasFocused = this._focused;
    this.show();
    // The press that focuses the field, or opens its list again after a pick.
    // The next one finds the list open, and places the caret.
    this._selectOnClick = onText && (!wasFocused || this._open);
  };

  /** On the click, not the press: the browser places the caret in between. A part selected by dragging stays. */
  private _onInputClick = (e: MouseEvent) => {
    const input = e.target as HTMLInputElement;
    if (this._selectOnClick && input.selectionStart === input.selectionEnd) this._selectLabel();
    this._selectOnClick = false;
  };

  // A press anywhere in the panel (an option, the padding, the no-results
  // message) keeps focus in the input: otherwise the input blurs, the list
  // closes, and blur commits the half-typed text with `allow-custom`.
  private _onPanelPointerDown = (e: PointerEvent) => {
    e.preventDefault();
  };

  private _onFocusOut = (e: FocusEvent) => {
    const next = e.relatedTarget as Node | null;
    if (next && this.shadowRoot?.contains(next)) return;
    this.hasInteracted = true;
    this._commitText();
    this._updateValidity();
    this.hide();
    this.requestUpdate();
  };

  // --- Render ---

  private _highlight(label: string): TemplateResult | string {
    return this.noHighlight ? label : highlightText(label, this._shownQuery);
  }

  private _highlightRich(markup: string): string {
    return this.noHighlight ? markup : this._richHighlighter.highlight(markup, this._shownQuery);
  }

  /** Decorative: the "Loading" text and the live region carry the state. */
  private _renderSpinner() {
    const spinner = staticTag('spinner');
    return staticHtml`<${spinner} aria-hidden="true"></${spinner}>`;
  }

  override render() {
    const filtered = this._filtered;
    const activeId = this._nav.activeDescendant;
    const activeIndex = this._nav.activeIndex;
    const refused = (this.required && !this.value) || Boolean(this._customError);
    // A disabled field is not validated.
    const invalid = !this.disabled && (this._flaggedInvalid || (this.hasInteracted && refused));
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
        part="combobox"
        @focusout=${this._onFocusOut}
      >
        <div
          class="control"
          part="control"
          @pointerdown=${this._onControlPointerDown}
        >
          <slot name="prefix"></slot>
          <input
            class="input"
            part="input"
            type="text"
            role="combobox"
            autocomplete="off"
            spellcheck="false"
            .placeholder=${this.placeholder}
            ?disabled=${this.disabled}
            aria-label=${this._name || nothing}
            aria-autocomplete="list"
            aria-haspopup="listbox"
            aria-expanded=${this._open ? 'true' : 'false'}
            aria-controls=${this._listId}
            aria-activedescendant=${activeId ?? nothing}
            aria-required=${this.required ? 'true' : nothing}
            aria-invalid=${invalid ? 'true' : nothing}
            @click=${this._onInputClick}
            @input=${this._onInput}
            @keydown=${this._onKeyDown}
          />
          <span class="actions">
            ${
              this.withClear && (this.value || this._query)
                ? html`<button
                    class="clear-button"
                    part="clear"
                    type="button"
                    tabindex="-1"
                    aria-label=${this._localize.term('clear')}
                    @click=${this._clear}
                  ></button>`
                : nothing
            }
            <span
              class="chevron"
              part="chevron"
              aria-hidden="true"
              >${this.loading ? this._renderSpinner() : nothing}</span
            >
          </span>
        </div>

        <div
          class="panel"
          part="panel"
          popover="manual"
          @pointerdown=${this._onPanelPointerDown}
        >
          <ul
            class="listbox"
            part="listbox"
            role="listbox"
            id=${this._listId}
            aria-label=${this._name || this._localize.term('suggestions')}
            aria-busy=${this.loading ? 'true' : nothing}
            data-nav=${this._nav.keyboard ? 'keyboard' : 'pointer'}
            ?data-divided=${!this._shownQuery}
            @pointermove=${this._nav.onPointerMove}
            @pointerleave=${this._onListPointerLeave}
          >
            ${renderOptionGroups(
              filtered,
              (item, i) =>
                html`<li
                  class="option"
                  part="option"
                  id=${this._nav.optionId(i)}
                  role="option"
                  aria-selected=${i === activeIndex ? 'true' : 'false'}
                  aria-disabled=${item.disabled ? 'true' : nothing}
                  data-current=${item.value === this.value ? '' : nothing}
                  @click=${() => this._commit(item)}
                >
                  ${
                    item.html
                      ? unsafeHTML(this._highlightRich(item.html))
                      : html`<span class="option-label">${this._highlight(item.label)}</span>`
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
          aria-atomic="true"
        >
          ${status}
        </div>
      </div>
    `;
  }
}

// Typed addEventListener for the colliding `change` / `input` names.
export interface Combobox {
  addEventListener<K extends keyof ComboboxEventMap>(
    type: K,
    listener: (this: Combobox, ev: ComboboxEventMap[K]) => void,
    options?: boolean | AddEventListenerOptions,
  ): void;
  addEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject,
    options?: boolean | AddEventListenerOptions,
  ): void;
  removeEventListener<K extends keyof ComboboxEventMap>(
    type: K,
    listener: (this: Combobox, ev: ComboboxEventMap[K]) => void,
    options?: boolean | EventListenerOptions,
  ): void;
  removeEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject,
    options?: boolean | EventListenerOptions,
  ): void;
}
