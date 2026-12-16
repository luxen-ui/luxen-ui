import { html, nothing, unsafeCSS } from 'lit';
import type { TemplateResult } from 'lit';
import { property, state } from 'lit/decorators.js';
import { unsafeHTML } from 'lit/directives/unsafe-html.js';
import type { Placement } from '@floating-ui/dom';
import { LuxenFormAssociatedElement } from '../../shared/luxen-form-associated-element.js';
import { PopoverController } from '../../shared/controllers/popover.js';
import { ListboxNavController } from '../../shared/controllers/listbox-nav.js';
import { DatalistObserverController } from '../../shared/controllers/datalist-observer.js';
import { LocalizeController } from '../../shared/localize.js';
import { RichHighlighter, highlightText, normalize } from '../../shared/highlight.js';
import { cls, uniqueId } from '../../registry.js';
import { adoptRichContentStyles, richOptionLabel } from '../../shared/rich-option.js';
import hostStyles from '../../shared/styles/host.styles.js';
import visuallyHiddenStyles from '../../shared/styles/visually-hidden.styles.js';
import suffixStyles from '../../shared/styles/select-item-suffix.styles.js';
import pickerCoreStyles from '../../shared/styles/picker-core.styles.js';
import rawStyles from './combobox.css?inline';

const styles = unsafeCSS(rawStyles);

export type ComboboxSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

/** A single option read from the `<datalist>`. */
export interface ComboboxItem {
  value: string;
  /** Plain text used for filtering and the input display. */
  label: string;
  disabled: boolean;
  /** Rich inner markup (from a non-empty `<option>`), projected into the row. */
  html?: string;
}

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

/** Fired when an option is committed (selected). Bubbles; not composed. */
export class ComboboxChangeEvent extends Event {
  readonly value: string;
  constructor(value: string) {
    super('change', { bubbles: true, composed: false, cancelable: false });
    this.value = value;
  }
}

/**
 * Fired as the user types, and when they clear the text (filter query changes).
 * Bubbles; not composed.
 */
export class ComboboxInputEvent extends Event {
  /** The current query text. */
  readonly value: string;
  /** Whether the text is still being composed (IME), like `InputEvent.isComposing`. */
  readonly isComposing: boolean;
  constructor(value: string, isComposing = false) {
    super('input', { bubbles: true, composed: false, cancelable: false });
    this.value = value;
    this.isComposing = isComposing;
  }
}

interface ComboboxEventMap {
  change: ComboboxChangeEvent;
  input: ComboboxInputEvent;
}

/**
 * A text input paired with a filterable list of options (the ARIA combobox
 * pattern). Options are authored as a native `<datalist>` of `<option>` —
 * the same authoring surface as `l-select`. Form-associated.
 *
 * @summary A searchable text input with a filtered list of options.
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
 * @event change - Fired when an option is selected, or with `allow-custom` when typed text is committed (Enter, or leaving the field). Bubbles. Not cancelable. Properties: `value: string`.
 * @event input - Fired as the user types, and when they clear the text. Bubbles. Not cancelable. Properties: `value: string` (the query), `isComposing: boolean` (text still being composed, IME).
 * @event show - Fired before the list opens. Cancelable.
 * @event hide - Fired before the list closes. Cancelable.
 *
 * @csspart combobox - The host wrapper.
 * @csspart control - The input control row (input + clear + chevron).
 * @csspart input - The text input.
 * @csspart panel - The floating popover panel.
 * @csspart listbox - The options container.
 * @csspart option - Each option row.
 * @csspart empty - The "no results" message.
 *
 * @cssproperty [--height=var(--l-form-control-height)] - Control height. The clear button and the chevron
 *   each take a square of this height (borders excluded), so their hit area and spacing follow it.
 * @cssproperty [--l-form-control-icon-size=1em] - Glyph size of the clear button and the chevron (global form-control
 *   token; set it here or on any ancestor). Changes the glyph only — the hit area follows `--height`.
 * @cssproperty [--chevron-icon=var(--l-icon-chevron-down)] - Chevron glyph as a `url()`, for this element alone. Masked, so its color comes from
 *   the control, not the image. Re-skin `--l-icon-chevron-down` on `:root` to change every chevron at once.
 * @cssproperty [--clear-icon=var(--l-icon-clear)] - Clear button glyph as a `url()`, for this element alone. Re-skin `--l-icon-clear` on
 *   `:root` to change every clear button at once.
 * @cssproperty [--border-radius] - Control + panel radius.
 * @cssproperty [--background] - Panel background.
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
  });

  // The `<datalist>` is light DOM the consumer owns and rewrites in place;
  // re-read it so the input tracks the options it was given.
  private _options = new DatalistObserverController(this, () => this._syncItems());

  /** Selected value (the chosen option's `value`). */
  @property({ reflect: true })
  accessor value = '';

  /** Placeholder text in the input. */
  @property()
  accessor placeholder = '';

  /** Accessible label for the input. */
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
   * commits the text; text naming an option (case, accents and surrounding
   * spaces aside) selects that option.
   */
  @property({ type: Boolean, reflect: true, attribute: 'allow-custom' })
  accessor allowCustom = false;

  /**
   * Wrap the matching substring of each option in `<mark>` — the label of a
   * plain option, the title and description of a rich one.
   */
  @property({ type: Boolean })
  accessor highlight = true;

  /** Panel placement relative to the control. */
  @property()
  accessor placement: Placement = 'bottom-start';

  /** Override the option filter. `(item, query) => boolean`. */
  filter: ComboboxFilter = defaultFilter;

  @state() private accessor _open = false;
  @state() private accessor _query = '';
  @state() private accessor _items: ComboboxItem[] = [];

  /**
   * The user edited the text since it last showed the value. Blur commits only
   * then: comparing the text with the value's label is not enough, as the label
   * can change under an untouched input (options rewritten or reloaded).
   */
  private _edited = false;

  private get _controlEl() {
    return this.shadowRoot?.querySelector<HTMLElement>('.control') ?? null;
  }
  private get _panelEl() {
    return this.shadowRoot?.querySelector<HTMLElement>('.panel') ?? null;
  }
  private get _inputEl() {
    return this.shadowRoot?.querySelector<HTMLInputElement>('.input') ?? null;
  }

  override connectedCallback() {
    super.connectedCallback();
    // Sync rather than plain-read: the observer is disconnected while detached,
    // so options may have been re-labelled behind our back and the input — which
    // holds its own text, not a render of `_items` — would stay on the old one.
    this._syncItems();
    this._defaultFormValue = this.value;
    this._syncFormValue(this.value);
  }

  override updated(changed: Map<string, unknown>) {
    if (changed.has('value')) {
      this._syncFormValue(this.value);
      this._updateValidity();
      if (!this._open) this._resetDisplay();
    }
  }

  override formResetCallback() {
    this.value = this._defaultFormValue;
    this._query = '';
    this._nav.reset();
    super.formResetCallback();
    this._resetDisplay();
  }

  override formStateRestoreCallback(state: string) {
    this.value = state;
    this._syncFormValue(state);
  }

  // --- Items (read from the light-DOM <datalist>) ---

  private _readItems() {
    const list = this.querySelector('datalist');
    // Not `list.options`: Firefox leaves disabled options out of it.
    const opts = list ? Array.from(list.querySelectorAll('option')) : [];
    this._items = opts.map((o) => {
      const rich = o.childElementCount > 0;
      const label = richOptionLabel(o);
      return { value: o.value, label, disabled: o.disabled, html: rich ? o.innerHTML : undefined };
    });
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
    if (!this._open) {
      if (untouched) this._resetDisplay();
      return;
    }
    this._nav.setActive(active ? this._filtered.findIndex((i) => i.value === active.value) : -1);
  }

  private _labelForValue(value: string): string {
    return this._items.find((i) => i.value === value)?.label ?? (this.allowCustom ? value : '');
  }

  private get _filtered(): ComboboxItem[] {
    return this._items.filter((i) => this.filter(i, this._query));
  }

  private _resetDisplay() {
    const input = this._inputEl;
    if (input) input.value = this._labelForValue(this.value);
    this._edited = false;
  }

  // --- Validity ---

  private _updateValidity() {
    if (this.required && !this.value) {
      this.setValidity(
        { valueMissing: true },
        this._localize.term('selectOption'),
        this._inputEl ?? undefined,
      );
    } else {
      this.setValidity({});
    }
  }

  // --- Open / close ---

  /** Opens the list of options. Does nothing when the combobox is disabled or already open, or when a listener cancels the `show` event. */
  show() {
    if (this._open || this.disabled) return;
    this._readItems();
    if (!this.dispatchEvent(new Event('show', { cancelable: true }))) return;
    this._open = true;
    // Pre-activate the chosen option so a screen reader announces the current
    // selection when the list opens (only when not actively filtering).
    if (this.value && !this._query) {
      this._nav.setActive(this._filtered.findIndex((i) => i.value === this.value));
    }
    this.updateComplete.then(() => {
      const panel = this._panelEl;
      panel?.showPopover?.();
      this._floating.startPositioning({
        placement: this.placement,
        distance: 4,
        minWidth: 'trigger',
        fitViewport: true,
      });
    });
  }

  /** Closes the list of options and puts the input back to the selected option's label. Does nothing when a listener cancels the `hide` event. */
  hide() {
    if (!this._open) return;
    if (!this.dispatchEvent(new Event('hide', { cancelable: true }))) return;
    this._open = false;
    // The input goes back to the value's label: a query left behind would
    // filter the next opening by text that is no longer there.
    this._query = '';
    this._nav.reset();
    const panel = this._panelEl;
    if (panel?.matches?.(':popover-open')) panel.hidePopover?.();
    this._floating.stopPositioning();
    this._resetDisplay();
  }

  // --- Selection ---

  /** `refocus: false` when focus is already leaving (blur), so it is not pulled back. */
  private _commit(item: ComboboxItem, refocus = true) {
    if (item.disabled) return;
    this.value = item.value;
    this._query = '';
    this.hasInteracted = true;
    this._edited = false;
    const input = this._inputEl;
    if (input) input.value = item.label;
    this._syncFormValue(this.value);
    this._updateValidity();
    this.dispatchEvent(new ComboboxChangeEvent(this.value));
    this.hide();
    if (refocus) input?.focus();
  }

  private _commitActiveOrCustom() {
    const filtered = this._filtered;
    const active = this._nav.activeIndex;
    if (active >= 0 && filtered[active]) {
      this._commit(filtered[active]);
      return;
    }
    const input = this._inputEl;
    if (this.allowCustom && input) this._commitText(input.value);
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
   * Commit typed text (`allow-custom`): the option it names, else the text
   * itself as a custom value. Shared by Enter and blur so both resolve the same
   * text to the same value. The text of a disabled option commits nothing, and
   * no `change` fires when the value stays the same.
   */
  private _commitText(text: string, refocus = true) {
    const match = this._optionForText(text);
    if (match?.disabled || (match ? match.value : text) === this.value) {
      this.hide();
      this._resetDisplay();
      return;
    }
    if (match) {
      this._commit(match, refocus);
      return;
    }
    this.value = text;
    this._query = '';
    this._edited = false;
    this._syncFormValue(this.value);
    this._updateValidity();
    this.dispatchEvent(new ComboboxChangeEvent(this.value));
    this.hide();
  }

  /**
   * On blur, `allow-custom` keeps what the user typed, as Enter would, instead
   * of reverting it. Nothing is committed unless the user edited the text, nor
   * when it is blank: emptying the text is not taken as clearing the selection
   * — the clear button and Escape do that.
   */
  private _commitTextOnBlur() {
    const text = this._inputEl?.value ?? '';
    if (!this._edited || !text.trim()) return;
    this._commitText(text, false);
  }

  private _clear() {
    const hadText = Boolean(this._inputEl?.value);
    this.value = '';
    this._query = '';
    this._nav.reset();
    if (this._inputEl) this._inputEl.value = '';
    this._syncFormValue('');
    this._updateValidity();
    // Emptying the text is an edit by the user, like the clear button of a
    // native search field: a host following the query through `input` must see
    // it go back to ''. `input` comes before `change`, as on the platform.
    if (hadText) this.dispatchEvent(new ComboboxInputEvent(''));
    this.dispatchEvent(new ComboboxChangeEvent(''));
    this._inputEl?.focus();
  }

  // --- Keyboard (navigation delegated to ListboxNavController) ---

  private _onKeyDown = (e: KeyboardEvent) => {
    // Arrow Up/Down move aria-activedescendant. Home/End are left to the input's
    // text cursor (APG editable combobox).
    if (this._nav.onKeyDown(e)) return;
    switch (e.key) {
      case 'Enter':
        if (this._open) {
          e.preventDefault();
          this._commitActiveOrCustom();
        }
        break;
      case 'Escape':
        if (this._open) {
          e.preventDefault();
          this.hide();
        } else if (this.value || this._inputEl?.value) {
          this._clear();
        }
        break;
      case 'Tab':
        if (this._open && this._nav.activeIndex >= 0) this._commitActiveOrCustom();
        break;
      default:
        break;
    }
  };

  private _onInput = (e: Event) => {
    // Swallow the inner <input>'s native `input`: it is composed, so it would
    // reach bubble-phase listeners on the host and its ancestors (retargeted,
    // without `value`) right after our own ComboboxInputEvent. They get a
    // single, typed `input`. Capture-phase listeners run before this handler
    // and still see the native event first.
    e.stopPropagation();
    this._query = (e.target as HTMLInputElement).value;
    this._edited = true;
    this._nav.reset();
    if (!this._open) this.show();
    this.dispatchEvent(
      new ComboboxInputEvent(this._query, e instanceof InputEvent && e.isComposing),
    );
  };

  private _onControlPointerDown = (e: PointerEvent) => {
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
      this._inputEl?.focus();
    }
    // The chevron toggles, like a native select's arrow: it closes an open list.
    // Anywhere else on the control only opens it, so clicking into the text to
    // move the caret never dismisses the suggestions.
    if (this._open) {
      if ((e.target as HTMLElement).closest('.chevron')) this.hide();
      return;
    }
    this.show();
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
    if (this.allowCustom) this._commitTextOnBlur();
    this._updateValidity();
    this.hide();
  };

  // --- Render ---

  private _highlight(label: string): TemplateResult | string {
    return this.highlight ? highlightText(label, this._query) : label;
  }

  private _highlightRich(markup: string): string {
    return this.highlight ? this._richHighlighter.highlight(markup, this._query) : markup;
  }

  override render() {
    const filtered = this._filtered;
    const activeId = this._nav.activeDescendant;
    const activeIndex = this._nav.activeIndex;
    const invalid = this.required && !this.value && this.hasInteracted;
    const status = !this._open
      ? ''
      : filtered.length === 0
        ? this._localize.term('noResults')
        : `${filtered.length} ${this._localize.term('suggestions')}`;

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
            aria-label=${this.label || nothing}
            aria-autocomplete="list"
            aria-haspopup="listbox"
            aria-expanded=${this._open ? 'true' : 'false'}
            aria-controls=${this._listId}
            aria-activedescendant=${activeId ?? nothing}
            aria-required=${this.required ? 'true' : nothing}
            aria-invalid=${invalid ? 'true' : nothing}
            @input=${this._onInput}
            @keydown=${this._onKeyDown}
          />
          <span class="actions">
            ${
              this.withClear && (this.value || this._query)
                ? html`<button
                    class="clear-button"
                    type="button"
                    tabindex="-1"
                    aria-label=${this._localize.term('clear')}
                    @click=${this._clear}
                  ></button>`
                : nothing
            }
            <span
              class="chevron"
              aria-hidden="true"
            ></span>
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
            aria-label=${this.label || this._localize.term('suggestions')}
            data-nav=${this._nav.keyboard ? 'keyboard' : 'pointer'}
            @pointermove=${this._nav.onPointerMove}
            @pointerleave=${this._nav.onPointerLeave}
          >
            ${filtered.map(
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
            filtered.length === 0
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
