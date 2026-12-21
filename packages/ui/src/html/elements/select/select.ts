import { html, nothing, unsafeCSS } from 'lit';
import { html as staticHtml, unsafeStatic } from 'lit/static-html.js';
import { property, state } from 'lit/decorators.js';
import { unsafeHTML } from 'lit/directives/unsafe-html.js';
import type { Placement } from '../../shared/placement.js';
import { LuxenFormAssociatedElement } from '../../shared/luxen-form-associated-element.js';
import { PopoverController } from '../../shared/controllers/popover.js';
import { ListboxNavController } from '../../shared/controllers/listbox-nav.js';
import { DatalistObserverController } from '../../shared/controllers/datalist-observer.js';
import { FormLabelsController } from '../../shared/controllers/form-labels.js';
import { LocalizeController } from '../../shared/localize.js';
import { RichHighlighter, highlightText, normalize } from '../../shared/highlight.js';
import { cls, tagName, uniqueId } from '../../registry.js';
import { staticTag } from '../../static-tag.js';
import { adoptRichContentStyles, richOptionLabel } from '../../shared/rich-option.js';
import hostStyles from '../../shared/styles/host.styles.js';
import visuallyHiddenStyles from '../../shared/styles/visually-hidden.styles.js';
import suffixStyles from '../../shared/styles/select-item-suffix.styles.js';
import pickerCoreStyles from '../../shared/styles/picker-core.styles.js';
import selectItemStyles from '../../shared/styles/select-item.styles.js';
import rawStyles from './select.css?inline';
// Registers the chip element used to render selected values in multiple mode.
import '../tag/index.js';
// Registers the spinner shown while `loading`.
import '../spinner/index.js';
import { SelectChangeEvent, SelectInputEvent } from './events.js';
export { SelectChangeEvent, SelectInputEvent } from './events.js';

const styles = unsafeCSS(rawStyles);

export type { Placement };

export type SelectSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

/** A single option read from the `<datalist>`. */
export interface SelectItem {
  value: string;
  /** Plain text used for filtering and the trigger display. */
  label: string;
  disabled: boolean;
  /** Authored `selected` attribute — seeds the initial value. */
  selected: boolean;
  /** Rich inner markup (from a non-empty `<option>`), projected into the row. */
  html?: string;
}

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

interface SelectEventMap {
  change: SelectChangeEvent;
  input: SelectInputEvent;
}

/**
 * A button-triggered, searchable select. A trigger shows the current selection,
 * opening a popover with a search box and a `role="listbox"` of options authored
 * as a native `<datalist>` of `<option>` — the same authoring surface as
 * `l-combobox` and the native `.l-select`. Form-associated.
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
 * @event change - Fired when the selection changes. Bubbles. Not cancelable. Properties: `value: string | string[]`.
 * @event input - Fired as the user types in the search box. Bubbles. Not cancelable. Properties: `value: string` (the query), `isComposing: boolean` (text still being composed, IME).
 * @event show - Fired before the listbox opens. Cancelable.
 * @event hide - Fired before the listbox closes. Cancelable.
 *
 * @csspart select - The host wrapper.
 * @csspart trigger - The button that opens the listbox.
 * @csspart value - The selection display inside the trigger.
 * @csspart chevron - The trigger chevron.
 * @csspart clear - The clear button.
 * @csspart panel - The floating popover panel.
 * @csspart search - The search input.
 * @csspart listbox - The options container.
 * @csspart option - Each option row.
 * @csspart empty - The "no results" message.
 * @csspart loading - The "Loading" row shown under the options while `loading`.
 *
 * @cssproperty [--height=var(--l-form-control-height)] - Control height. The clear button and the chevron
 *   each take a square of this height (borders excluded), so their hit area and spacing follow it.
 * @cssproperty [--l-form-control-icon-size=1em] - Glyph size of the clear button and the chevron (global form-control
 *   token; set it here or on any ancestor). Changes the glyph only — the hit area follows `--height`.
 * @cssproperty [--chevron-icon=var(--l-icon-chevron-down)] - Chevron glyph as a `url()`, for this element alone. Masked, so its color comes from
 *   the control, not the image. Re-skin `--l-icon-chevron-down` on `:root` to change every chevron at once.
 * @cssproperty [--clear-icon=var(--l-icon-clear)] - Clear button glyph as a `url()`, for this element alone. Re-skin `--l-icon-clear` on
 *   `:root` to change every clear button at once.
 * @cssproperty [--border-radius] - Trigger + panel radius.
 * @cssproperty [--background] - Panel background.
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
  });

  // The `<datalist>` is light DOM the consumer owns and rewrites in place;
  // re-read it so the closed trigger tracks the options it was given.
  private _options = new DatalistObserverController(this, () => this._syncItems());

  // A `<label for>` or an `l-form-field` names the host, not the shadow
  // combobox: copy the labels' text onto the trigger and the listbox. A
  // stopgap until Reference Target is Baseline: see FormLabelsController.
  private _labels = new FormLabelsController(this);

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
  filter: SelectFilter = defaultFilter;

  @state() private accessor _values: string[] = [];
  @state() private accessor _open = false;
  @state() private accessor _query = '';
  @state() private accessor _items: SelectItem[] = [];

  private _defaultValues: string[] = [];

  /** The selected value (single mode) or array of values (multiple mode). */
  get value(): string | string[] {
    return this.multiple ? [...this._values] : (this._values[0] ?? '');
  }
  set value(v: string | string[]) {
    this._values = Array.isArray(v) ? [...v] : v ? [v] : [];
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

  override get validationTarget() {
    return this._triggerEl ?? undefined;
  }

  override connectedCallback() {
    super.connectedCallback();
    this._readItems();
    // Seed the initial selection: an explicit `value` attribute wins, else the
    // authored `<option selected>` (declarative pre-selection — markup-driven).
    if (this._values.length === 0) {
      const attr = this.getAttribute('value');
      if (attr) {
        this._values = [attr];
      } else {
        const selected = this._items.filter((i) => i.selected).map((i) => i.value);
        this._values = this.multiple ? selected : selected.slice(0, 1);
      }
    }
    this._defaultValues = [...this._values];
    this._syncForm();
  }

  override updated(changed: Map<string, unknown>) {
    if (changed.has('_values') || changed.has('multiple')) {
      this._syncForm();
      this._updateValidity();
    }
  }

  override formResetCallback() {
    this._values = [...this._defaultValues];
    this._query = '';
    this._nav.reset();
    super.formResetCallback();
    this._syncForm();
  }

  override formStateRestoreCallback(state: string) {
    this.value = state;
    this._syncForm();
  }

  // --- Items (read from the light-DOM <datalist>) ---

  private _readItems() {
    const list = this.querySelector('datalist');
    // Not `list.options`: Firefox leaves disabled options out of it.
    const opts = list ? Array.from(list.querySelectorAll('option')) : [];
    this._items = opts.map((o) => {
      const rich = o.childElementCount > 0;
      const label = richOptionLabel(o);
      return {
        value: o.value,
        label,
        disabled: o.disabled,
        selected: o.hasAttribute('selected'),
        html: rich ? o.innerHTML : undefined,
      };
    });
    adoptRichContentStyles(this.shadowRoot, this._items);
  }

  /**
   * Re-read the options after the light DOM changed underneath us. The active
   * option is addressed by position in `_filtered`, so a list that grows or
   * shrinks while the listbox is open would silently move the keyboard
   * selection onto a different row (or off the end, leaving Enter dead).
   * Re-anchor it on the option the user had highlighted, and drop it when that
   * option is gone.
   */
  private _syncItems() {
    const active = this._open ? this._filtered[this._nav.activeIndex] : undefined;
    this._readItems();
    if (!this._open) return;
    this._nav.setActive(active ? this._filtered.findIndex((i) => i.value === active.value) : -1);
  }

  private _itemFor(value: string): SelectItem | undefined {
    return this._items.find((i) => i.value === value);
  }

  private get _filtered(): SelectItem[] {
    return this._items.filter((i) => this.filter(i, this._query));
  }

  // --- Validity ---

  /** Push the current selection to the form (single value, or one entry per value). */
  private _syncForm() {
    if (this.multiple) {
      const data = new FormData();
      for (const v of this._values) data.append(this.name, v);
      this._internals.setFormValue(data);
    } else {
      this._internals.setFormValue(this._values[0] ?? '');
    }
  }

  private _updateValidity() {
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

  // --- Open / close ---

  /** Opens the list of options. Does nothing when the select is disabled or already open, or when a listener cancels the `show` event. */
  show() {
    if (this._open || this.disabled) return;
    this._readItems();
    if (!this.dispatchEvent(new Event('show', { cancelable: true }))) return;
    this._open = true;
    this._query = '';
    // Pre-activate the (first) chosen option so a screen reader announces it on open.
    if (this._values.length) {
      this._nav.setActive(this._filtered.findIndex((i) => i.value === this._values[0]));
    }
    void this.updateComplete.then(() => {
      const panel = this._panelEl;
      panel?.showPopover?.();
      this._floating.startPositioning({
        placement: this.placement,
        distance: 4,
        minWidth: 'trigger',
        fitViewport: true,
      });
      // Move focus into the search box (or the listbox when not searchable).
      (this._searchEl ?? this._panelEl?.querySelector<HTMLElement>('.listbox'))?.focus();
      document.addEventListener('pointerdown', this._onDocumentPointerDown, true);
    });
  }

  /** Closes the list of options and moves focus back to the trigger, unless called with `{ focusTrigger: false }`. Does nothing when a listener cancels the `hide` event. */
  hide(options: { focusTrigger?: boolean } = {}) {
    const { focusTrigger = true } = options;
    if (!this._open) return;
    if (!this.dispatchEvent(new Event('hide', { cancelable: true }))) return;
    this._open = false;
    this._query = '';
    this._nav.reset();
    const panel = this._panelEl;
    if (panel?.matches?.(':popover-open')) panel.hidePopover?.();
    this._floating.stopPositioning();
    document.removeEventListener('pointerdown', this._onDocumentPointerDown, true);
    if (focusTrigger) this._triggerEl?.focus();
  }

  private _onDocumentPointerDown = (e: PointerEvent) => {
    // popover="manual" does not light-dismiss; do it ourselves.
    const path = e.composedPath();
    if (path.includes(this)) return;
    this.hasInteracted = true;
    this._updateValidity();
    this.hide({ focusTrigger: false });
  };

  // --- Selection ---

  /** Single: set the value and close. Multiple: toggle the value and stay open. */
  private _select(item: SelectItem) {
    if (item.disabled) return;
    this.hasInteracted = true;
    if (this.multiple) {
      this._values = this._values.includes(item.value)
        ? this._values.filter((v) => v !== item.value)
        : [...this._values, item.value];
      this.dispatchEvent(new SelectChangeEvent(this.value));
      this._searchEl?.focus();
    } else {
      this._values = [item.value];
      this.dispatchEvent(new SelectChangeEvent(this.value));
      this.hide();
    }
  }

  /** Deselect a single value (chip remove, multiple mode). */
  private _removeValue(value: string) {
    this._values = this._values.filter((v) => v !== value);
    this.hasInteracted = true;
    this.dispatchEvent(new SelectChangeEvent(this.value));
  }

  private _clear(e?: Event) {
    e?.stopPropagation();
    this._values = [];
    this.hasInteracted = true;
    this.dispatchEvent(new SelectChangeEvent(this.value));
    this._triggerEl?.focus();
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
      this.show();
    }
  };

  private _onPanelKeyDown = (e: KeyboardEvent) => {
    if (this._nav.onKeyDown(e)) return;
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
      case 'Escape':
        e.preventDefault();
        this.hide();
        break;
      case 'Tab':
        // Close once focus has moved on. Hiding the panel first removes the
        // focused element, and Firefox then restarts Tab from the top of the page.
        setTimeout(() => this.hide({ focusTrigger: false }));
        break;
      default:
        break;
    }
  };

  private _onSearchInput = (e: Event) => {
    // Swallow the search field's native `input`: it is composed, so it would
    // reach bubble-phase listeners on the host and its ancestors (retargeted,
    // without `value`) right after our own SelectInputEvent. They get a single,
    // typed `input`. Capture-phase listeners run before this handler and still
    // see the native event first.
    e.stopPropagation();
    this._query = (e.target as HTMLInputElement).value;
    this._nav.reset();
    this.dispatchEvent(new SelectInputEvent(this._query, e instanceof InputEvent && e.isComposing));
  };

  // --- Render ---

  private _renderSingleValue() {
    const selected = this._itemFor(this._values[0]);
    if (!selected) {
      return html`<span class="value-text placeholder">${this.placeholder}</span>`;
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
    return this._values.map((value) => {
      const item = this._itemFor(value);
      return staticHtml`<${chip}
        size="sm"
        removable
        part="tag"
        @remove=${(e: Event) => {
          e.preventDefault();
          this._removeValue(value);
        }}
        @click=${(e: Event) => e.stopPropagation()}
        >${item?.label ?? value}</${chip}
      >`;
    });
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
    const onClick = () => (this._open ? this.hide() : this.show());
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
          aria-haspopup="listbox"
          aria-expanded=${this._open ? 'true' : 'false'}
          aria-controls=${this._listId}
          aria-label=${this._name || nothing}
          aria-required=${this.required ? 'true' : nothing}
          aria-invalid=${invalid ? 'true' : nothing}
          @click=${onClick}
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
          @click=${onClick}
          @keydown=${this._onTriggerKeyDown}
        >
          ${inner}
        </button>`;
  }

  override render() {
    const filtered = this._filtered;
    const activeId = this._nav.activeDescendant;
    const activeIndex = this._nav.activeIndex;
    const invalid = this.required && this._values.length === 0 && this.hasInteracted;
    const hasValue = this._values.length > 0;
    // While loading, an empty list is not yet a "no results": announce the
    // fetch instead, then the count once the options arrive.
    const status = !this._open
      ? ''
      : this.loading
        ? this._localize.term('loading')
        : filtered.length === 0
          ? this._localize.term('noResults')
          : `${filtered.length} ${this._localize.term('suggestions')}`;

    return html`
      <div
        class="base"
        part="select"
      >
        ${this._renderTrigger(invalid)}
        ${
          this.withClear && hasValue
            ? html`<button
                class="clear-button"
                part="clear"
                type="button"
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
            aria-label=${this._name || this._localize.term('suggestions')}
            aria-multiselectable=${this.multiple ? 'true' : nothing}
            aria-busy=${this.loading ? 'true' : nothing}
            aria-activedescendant=${!this.searchable ? (activeId ?? nothing) : nothing}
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
                  aria-selected=${this._values.includes(item.value) ? 'true' : 'false'}
                  aria-disabled=${item.disabled ? 'true' : nothing}
                  data-active=${i === activeIndex ? '' : nothing}
                  data-current=${this._values.includes(item.value) ? '' : nothing}
                  @pointerdown=${(e: Event) => e.preventDefault()}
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
