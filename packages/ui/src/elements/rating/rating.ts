import { html, nothing, unsafeCSS } from 'lit';
import type { PropertyValues } from 'lit';
import { property, state } from 'lit/decorators.js';
import { live } from 'lit/directives/live.js';
import { LuxenFormAssociatedElement } from '../../shared/luxen-form-associated-element.js';
import { FormLabelsController } from '../../shared/controllers/form-labels.js';
import { LocalizeController } from '../../shared/localize.js';
import { uniqueId } from '../../registry.js';
import hostStyles from '../../shared/styles/host.styles.js';
import rawStyles from './rating.shadow.css?inline';
import { RatingChangeEvent } from './events.js';
export { RatingChangeEvent } from './events.js';

const styles = unsafeCSS(rawStyles);

interface RatingEventMap {
  change: RatingChangeEvent;
}

/**
 * A star rating: read-only by default, a form control with `edit-mode`.
 * Form-associated: the value is submitted under `name`, and an empty rating
 * (`0`) submits nothing.
 *
 * @summary Shows or collects a star rating.
 *
 * @example
 * ```html
 * <l-rating value="3.5"></l-rating>
 * ```
 *
 * @example Editable
 * ```html
 * <l-rating label="Rate this product" name="score" edit-mode></l-rating>
 * ```
 *
 * @csspart label - The text of the current star, shown in edit mode when `labels` is set.
 * @csspart clear - The button that clears the rating, with `with-clear`.
 *
 * @cssproperty [--icon-size=1.25rem] - The size of each icon.
 * @cssproperty [--active-color=var(--l-rating-active-color)] - The fill color for rated icons.
 * @cssproperty [--inactive-color=var(--l-rating-inactive-color)] - The fill color for empty icons.
 * @cssproperty [--spacing=0px] - The spacing between icons. Tailwind CSS uses the same name for its spacing scale, so its spacing utilities (`mt-4`) have no effect on the element itself: put them on a wrapper.
 * @cssproperty --icon - Custom SVG shape as a `url()`. Defaults to a 5-pointed star.
 *
 * @event change - Emitted when the user changes the rating in edit mode. Bubbles. Not cancelable. Properties: `name: string`, `value: string`, `checked: boolean`, `sourceEvent: Event`.
 *
 * @customElement l-rating
 */
// oxlint-disable-next-line typescript/no-unsafe-declaration-merging -- typed addEventListener overloads merged below; no uninitialized properties.
export class Rating extends LuxenFormAssociatedElement {
  static override styles = [hostStyles, styles];

  private _localize = new LocalizeController(this);

  // Names the stars from the associated `<label>` elements, which only reach
  // the host.
  private _labels = new FormLabelsController(this);

  /**
   * Group name of the radios when the element has no `name`. Radios without a
   * name are not a group: each one is a Tab stop and the arrow keys do not move
   * between them.
   */
  private readonly _groupName = uniqueId('rating');

  /** Message set by the page with `setCustomValidity()`, kept until it clears it. */
  private _customError = '';

  /** The star under the pointer, or 0. */
  @state() private accessor _preview = 0;

  /** Lets the user pick a rating. Read-only otherwise. */
  @property({ type: Boolean, reflect: true, attribute: 'edit-mode' })
  accessor editMode = false;

  /** Accessible name: what is being rated. Defaults to the text of the associated `<label>`. */
  @property()
  accessor label = '';

  /** Text of each star in edit mode, from the first to the last, separated by `|` in the attribute. */
  @property({
    type: Array,
    reflect: true,
    converter: {
      fromAttribute: (value: string | null) => (value ? value.split('|') : []),
      toAttribute: (value: string[]) => (value?.length ? value.join('|') : null),
    },
  })
  accessor labels: string[] = [];

  /** Number of stars filled, from `0` (no rating) to `length`. Can be fractional when read-only; rounded to a whole star in edit mode. */
  @property({ type: Number, reflect: true })
  accessor value = 0;

  /** Number of stars. */
  @property({ type: Number, reflect: true })
  accessor length = 5;

  /** Show a clear button in edit mode once a star is picked. */
  @property({ type: Boolean, reflect: true, attribute: 'with-clear' })
  accessor withClear = false;

  /** Optional callback returning a CSS `url()` string for a given position (1-based). */
  @property({ attribute: false })
  accessor getIcon: ((value: number) => string) | undefined;

  /** The checked star, else the first one: where Tab enters the rating. */
  override get validationTarget(): HTMLElement | undefined {
    const checked = this.shadowRoot?.querySelector<HTMLElement>('input:checked');
    return checked ?? this.shadowRoot?.querySelector<HTMLElement>('input') ?? undefined;
  }

  override connectedCallback() {
    super.connectedCallback();
    // Only the first time: moving the element keeps the value a reset restores.
    if (!this.hasUpdated) this._defaultFormValue = String(this._normalize(this.value));
    this._syncFormValue(String(this._normalize(this.value)));
    this.addEventListener('click', this._onHostClick);
    this.addEventListener('invalid', this._onInvalid);
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this.removeEventListener('click', this._onHostClick);
    this.removeEventListener('invalid', this._onInvalid);
    this._preview = 0;
  }

  override willUpdate(changed: PropertyValues<this>) {
    if (changed.has('length')) this.length = Math.max(0, Math.floor(this.length) || 0);
    this.value = this._normalize(this.value);
    // The value has the last word: a preview must not hide a change.
    if (changed.has('value') || changed.has('disabled') || !this.editMode) this._preview = 0;
  }

  override updated() {
    this._syncFormValue(String(this.value));
    this._updateValidity();
    this._describe(this.shadowRoot?.querySelector('.rating, .rating-edit'));
  }

  /** Focuses the checked star, or the first one, in edit mode. */
  override focus(options?: FocusOptions) {
    this.validationTarget?.focus(options);
  }

  // --- Form ---

  override formResetCallback() {
    this.value = Number(this._defaultFormValue);
    super.formResetCallback();
    // `hasInteracted` is not reactive: drop the error even if the value stays.
    this.requestUpdate();
  }

  override formStateRestoreCallback(restored: string, _mode: 'restore' | 'autocomplete') {
    this.value = Number(restored);
    this._syncFormValue(restored);
  }

  /** An empty rating submits nothing, like a group of radios with none checked. */
  protected override _syncFormValue(value: string) {
    this._internals.setFormValue(Number(value) > 0 ? value : null, value);
  }

  /** Set a custom validity message. Pass `''` to clear. */
  override setCustomValidity(message: string) {
    this._customError = message;
    this._updateValidity();
    this.requestUpdate();
  }

  private get _isMissing() {
    return this.editMode && this.required && !this.value;
  }

  private _updateValidity() {
    const valueMissing = this._isMissing;
    if (!valueMissing && !this._customError) {
      this.setValidity({});
      return;
    }
    this.setValidity(
      { valueMissing, customError: !!this._customError },
      this._customError || this._localize.term('selectRating'),
    );
  }

  /** Fired by a refused submission, `reportValidity()` or `checkValidity()`. */
  private _onInvalid = () => {
    this.hasInteracted = true;
    this.requestUpdate();
  };

  /** A click on its `<label>` reaches the element itself: focus the stars, as for a native field. */
  private _onHostClick = (event: Event) => {
    if (event.composedPath()[0] === this) this.focus();
  };

  // --- Value ---

  /** A value the stars can show: within bounds, and a whole star in edit mode. */
  private _normalize(value: number) {
    const bounded = Math.min(Math.max(Number(value) || 0, 0), Math.floor(this.length) || 0);
    return this.editMode ? Math.round(bounded) : bounded;
  }

  private _setValue(value: number) {
    this.value = value;
    this.hasInteracted = true;
    // Before any event leaves: a listener may read or submit the form.
    this._syncFormValue(String(value));
    this._updateValidity();
  }

  private _emitChange(sourceEvent: Event) {
    this.dispatchEvent(
      new RatingChangeEvent({
        name: this.name,
        value: String(this.value),
        checked: this.value > 0,
        sourceEvent,
      }),
    );
  }

  private _onRadioInput = (event: Event) => {
    this._setValue(Number((event.currentTarget as HTMLInputElement).value));
  };

  private _onRadioChange = (event: Event) => {
    event.stopPropagation();
    this._emitChange(event);
  };

  private _onClear = (event: Event) => {
    this._setValue(0);
    // The button is about to hide: keep the focus in the rating.
    this.shadowRoot?.querySelector<HTMLElement>('input')?.focus();
    this._emitChange(event);
  };

  // --- Render ---

  /** One star, filled from 0 to 1. */
  private _renderIcon(position: number, fill: number) {
    const icon = this.getIcon?.(position);
    return html`<span
      class="icon ${fill === 1 ? 'active' : ''}"
      style=${`--_fill: ${fill * 100}%${icon ? `; --_icon: ${icon}` : ''}`}
    ></span>`;
  }

  private _renderLabel(position: number) {
    // Every text is laid out in the same cell, so the widest one sets the
    // width and hovering the stars never moves what follows.
    return html`<div class="rating-label">
      <span part="label">${this.labels[position - 1] ?? ''}</span>
      ${this.labels.map(
        (text) =>
          html`<span
            class="sizer"
            aria-hidden="true"
            >${text}</span
          >`,
      )}
    </div>`;
  }

  override render() {
    const name = this.label || this._labels.text;
    const positions = Array.from({ length: this.length }, (_, i) => i + 1);

    if (!this.editMode) {
      const rating = this._localize.term('ratingValue', this.value, this.length);
      return html`<div
        class="rating"
        role="img"
        aria-label=${name ? `${name}: ${rating}` : rating}
      >
        ${positions.map((v) => this._renderIcon(v, Math.min(Math.max(this.value - v + 1, 0), 1)))}
      </div>`;
    }

    const shown = this._preview || this.value;
    const invalid =
      this._flaggedInvalid || (this.hasInteracted && (this._isMissing || !!this._customError));

    return html`
      <div class="wrapper">
        <div
          class="rating-edit"
          role="radiogroup"
          aria-label=${name || nothing}
          aria-required=${this.required ? 'true' : nothing}
          aria-invalid=${invalid ? 'true' : nothing}
          aria-disabled=${this.disabled ? 'true' : nothing}
          @pointerleave=${() => (this._preview = 0)}
        >
          ${positions.map(
            (v) => html`
              <label
                class="icon-wrapper"
                @pointerenter=${() => (this._preview = v)}
              >
                <input
                  type="radio"
                  name=${this.name || this._groupName}
                  value=${v}
                  aria-label=${this.labels[v - 1] || this._localize.term('ratingStars', v)}
                  .checked=${live(this.value === v)}
                  ?disabled=${this.disabled}
                  @input=${this._onRadioInput}
                  @change=${this._onRadioChange}
                />
                ${this._renderIcon(v, v <= shown ? 1 : 0)}
              </label>
            `,
          )}
        </div>
        ${
          this.withClear
            ? html`<button
                class="clear-button"
                part="clear"
                type="button"
                aria-label=${this._localize.term('clear')}
                ?disabled=${this.disabled}
                ?data-empty=${!this.value}
                @click=${this._onClear}
              ></button>`
            : nothing
        }
        ${this.labels.length ? this._renderLabel(shown) : nothing}
      </div>
    `;
  }
}

// Types `addEventListener('change', …)` as `RatingChangeEvent` on this element
// (the global event map can't be augmented for the colliding name `change`).
// See the SegmentedControl interface in segmented-control.ts for the full rationale and the gotchas.
export interface Rating {
  addEventListener<K extends keyof RatingEventMap>(
    type: K,
    listener: (this: Rating, ev: RatingEventMap[K]) => void,
    options?: boolean | AddEventListenerOptions,
  ): void;
  addEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject,
    options?: boolean | AddEventListenerOptions,
  ): void;
  removeEventListener<K extends keyof RatingEventMap>(
    type: K,
    listener: (this: Rating, ev: RatingEventMap[K]) => void,
    options?: boolean | EventListenerOptions,
  ): void;
  removeEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject,
    options?: boolean | EventListenerOptions,
  ): void;
}
