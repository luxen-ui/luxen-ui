import { LitElement, html, nothing, unsafeCSS } from 'lit';
import type { PropertyValues } from 'lit';
import { property, state } from 'lit/decorators.js';
import { LuxenFormAssociatedElement } from '../../shared/luxen-form-associated-element.js';
import { LocalizeController } from '../../shared/localize.js';
import hostStyles from '../../shared/styles/host.styles.js';
import rawStyles from './slider.shadow.css?inline';
import { SliderInputEvent, SliderChangeEvent } from './events.js';
export { SliderInputEvent, SliderChangeEvent } from './events.js';

const styles = unsafeCSS(rawStyles);

export type SliderSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';
export type SliderOrientation = 'horizontal' | 'vertical';

type Thumb = 'min' | 'max' | 'value';

/** A press on the slider, from `pointerdown` to its release. */
interface Drag {
  pointerId: number;
  /** Null while two thumbs share a value: the first movement tells which one to move. */
  thumb: Thumb | null;
  /** Distance, in value, between the pointer and the thumb it grabbed. */
  offset: number;
  /** The values before the press. */
  start: number[];
}

/**
 * `v` as a number, else `fallback` (missing or mistyped attribute). `v` can be a
 * string: Vue assigns `value="40"` as a property, which skips Lit's conversion.
 */
function finite(v: number | string | null | undefined, fallback: number): number {
  const n = typeof v === 'string' && v.trim() ? Number(v) : v;
  return typeof n === 'number' && Number.isFinite(n) ? n : fallback;
}

/** Number of decimals `n` is written with: 2 for 0.25, 7 for 1e-7. */
function decimals(n: number): number {
  const [digits = '', exponent = '0'] = String(n).split('e');
  return Math.max(0, (digits.split('.')[1]?.length ?? 0) - Number(exponent));
}

interface SliderEventMap {
  input: SliderInputEvent;
  change: SliderChangeEvent;
}

/**
 * A single- or dual-thumb range slider. Pick a numeric value, or a min–max
 * range with `range`. Form-associated: the value is submitted under `name`
 * (range mode submits the low and high values as two entries). It always has a
 * value, so `required` has no effect.
 *
 * @summary Picks a value, or a range, between a minimum and a maximum.
 *
 * @example
 * ```html
 * <l-slider label="Volume" min="0" max="100" value="40" name="volume"></l-slider>
 * ```
 *
 * @example Range (min–max)
 * <l-slider label="Price" range min="0" max="100" min-value="20" max-value="70" name="price"></l-slider>
 *
 * @event input - Fired each time the value changes, while a thumb is dragged or stepped from the keyboard. Bubbles. Not cancelable. Properties: `value: number`, `values: number[]`.
 * @event change - Fired when a changed value is committed: a thumb is released on a new value, or a key moves it. Bubbles. Not cancelable. Properties: `value: number`, `values: number[]`.
 *
 * @csspart slider - The slider container.
 * @csspart track - The full-width rail.
 * @csspart indicator - The filled portion of the rail.
 * @csspart thumb - Each draggable thumb.
 * @csspart tooltip - The value tooltip shown above a thumb when `with-tooltip` is set.
 *
 * @cssproperty [--track-thickness] - Thickness of the rail.
 * @cssproperty [--thumb-size] - Diameter of each thumb.
 * @cssproperty [--track-color=color-mix(in oklab, var(--indicator-color) 20%, transparent)] - Color of the unfilled rail.
 * @cssproperty [--indicator-color=var(--l-form-control-activated-color)] - Color of the filled portion.
 * @cssproperty [--thumb-color] - Background color of the thumbs.
 * @cssproperty [--length=11rem] - Height of a vertical slider.
 *
 * @customElement l-slider
 */
// oxlint-disable-next-line typescript/no-unsafe-declaration-merging -- typed addEventListener overloads merged below; no uninitialized properties.
export class Slider extends LuxenFormAssociatedElement {
  static override styles = [hostStyles, styles];

  // `focus()` and a click on a `<label for>` reach the (first) thumb.
  static override shadowRootOptions: ShadowRootInit = {
    ...LitElement.shadowRootOptions,
    delegatesFocus: true,
  };

  private _localize = new LocalizeController(this);

  /** Minimum value. */
  @property({ type: Number, reflect: true })
  accessor min = 0;

  /** Maximum value. */
  @property({ type: Number, reflect: true })
  accessor max = 100;

  /** Step increment, counted from `min`. */
  @property({ type: Number, reflect: true })
  accessor step = 1;

  /** Single-thumb value. */
  @property({ type: Number, reflect: true })
  accessor value = 0;

  /** Enable a two-thumb min–max range. */
  @property({ type: Boolean, reflect: true })
  accessor range = false;

  /** Lower value (range mode). Defaults to `min`. */
  @property({ type: Number, reflect: true, attribute: 'min-value' })
  accessor minValue: number | undefined;

  /** Upper value (range mode). Defaults to `max`. */
  @property({ type: Number, reflect: true, attribute: 'max-value' })
  accessor maxValue: number | undefined;

  /** Accessible label for the slider (and base for the range thumbs' names). */
  @property()
  accessor label = '';

  /** Control size. */
  @property({ reflect: true })
  accessor size: SliderSize = 'md';

  /** Layout axis. Vertical sliders increase upward. */
  @property({ reflect: true })
  accessor orientation: SliderOrientation = 'horizontal';

  /** Show a tooltip with the current value while a thumb is focused or dragged. */
  @property({ type: Boolean, reflect: true, attribute: 'with-tooltip' })
  accessor withTooltip = false;

  /**
   * Formats a value for the tooltip and the `aria-valuetext` announcement.
   * Assign a function `(value: number) => string`, e.g. to add a unit or currency.
   */
  @property({ attribute: false })
  accessor valueFormatter: ((value: number) => string) | undefined;

  /** The press in progress, or null. */
  @state() private accessor _drag: Drag | null = null;

  private _hasDefault = false;

  override connectedCallback() {
    super.connectedCallback();
    // The first connection only: moving the element must not turn the user's
    // value into the one a form reset restores.
    if (!this._hasDefault) {
      this._hasDefault = true;
      this._defaultFormValue = this._serialize();
    }
    this._syncForm();
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this._drag = null;
  }

  override willUpdate() {
    this._normalize();
    if (this.disabled) this._drag = null;
  }

  override updated() {
    this._syncForm();
    this._describe(...(this.shadowRoot?.querySelectorAll('.thumb') ?? []));
  }

  override formResetCallback() {
    super.formResetCallback();
    this._drag = null;
    this._restore(this._defaultFormValue);
  }

  override formStateRestoreCallback(state: string) {
    this._restore(state);
  }

  // --- Value helpers ---

  /** `min`, `max` and `step`, with the defaults in place of unusable numbers. */
  private get _bounds() {
    const min = finite(this.min, 0);
    const max = Math.max(finite(this.max, 100), min);
    const step = finite(this.step, 1);
    return { min, max, step: step > 0 ? step : 1 };
  }

  /** The closest value a thumb can take: a whole number of steps from `min`, up to `max`. */
  private _snap(v: number): number {
    const { min, max, step } = this._bounds;
    // The epsilon absorbs binary rounding: 0.3 / 0.1 is 2.9999999999999996.
    const lastStep = Math.floor((max - min) / step + 1e-9);
    const steps = Math.min(Math.max(Math.round((v - min) / step), 0), lastStep);
    const precision = Math.min(Math.max(decimals(step), decimals(min)), 100);
    return Number((min + steps * step).toFixed(precision));
  }

  /** Bring the values onto a step inside [min, max] and, in range mode, in order. */
  private _normalize() {
    if (this.range) {
      const [low, high] = this.values as [number, number];
      this.maxValue = this._snap(high);
      this.minValue = Math.min(this._snap(low), this.maxValue);
    } else {
      this.value = this._snap(finite(this.value, 0));
    }
  }

  private _ratio(v: number): number {
    const { min, max } = this._bounds;
    return max > min ? (v - min) / (max - min) : 0;
  }

  /** Current thumb values, low to high. */
  get values(): number[] {
    const { min, max } = this._bounds;
    return this.range
      ? [finite(this.minValue, min), finite(this.maxValue, max)]
      : [finite(this.value, 0)];
  }

  private _serialize(): string {
    return this.values.join(',');
  }

  /** Apply values written by `_serialize()`. */
  private _restore(serialized: string) {
    this._assign(serialized.split(',').map(Number));
    this._normalize();
    this._syncForm();
  }

  private _assign(values: number[]) {
    if (this.range) [this.minValue, this.maxValue] = values;
    else this.value = finite(values[0], 0);
  }

  private _syncForm() {
    if (this.range) {
      const data = new FormData();
      if (this.name) for (const v of this.values) data.append(this.name, String(v));
      // The second argument is what `formStateRestoreCallback` gets back.
      this._internals.setFormValue(data, this._serialize());
    } else {
      this._syncFormValue(this._serialize());
    }
  }

  // --- Mutations ---

  /** Move a thumb. Returns false, and fires nothing, when its value stays the same. */
  private _set(thumb: Thumb, raw: number): boolean {
    const before = this._valueOf(thumb);
    const next = this._snap(raw);
    if (thumb === 'min') {
      this.minValue = Math.min(next, this._valueOf('max'));
    } else if (thumb === 'max') {
      this.maxValue = Math.max(next, this._valueOf('min'));
    } else {
      this.value = next;
    }
    if (this._valueOf(thumb) === before) return false;
    this.hasInteracted = true;
    this._emit(SliderInputEvent);
    return true;
  }

  /** The form gets the value first, so a listener can read or submit it. */
  private _emit(EventClass: typeof SliderInputEvent | typeof SliderChangeEvent) {
    this._syncForm();
    this.dispatchEvent(new EventClass(this.values));
  }

  private _valueOf(thumb: Thumb): number {
    return this.values[thumb === 'max' ? 1 : 0];
  }

  private _format(v: number): string {
    return this.valueFormatter ? this.valueFormatter(v) : String(v);
  }

  // --- Keyboard (APG slider pattern) ---

  private _onKeyDown(thumb: Thumb, e: KeyboardEvent) {
    // Alt, Ctrl and Command combinations belong to the browser.
    if (this.disabled || e.altKey || e.ctrlKey || e.metaKey) return;
    const { min, max, step } = this._bounds;
    const big = Math.max(step, (max - min) / 10);
    const current = this._valueOf(thumb);
    // A horizontal slider in a right-to-left page grows leftward, so the arrow
    // pointing that way is the one that increases (APG slider pattern).
    const flip = this.orientation !== 'vertical' && this._isRtl() ? -1 : 1;
    let next: number | undefined;

    switch (e.key) {
      case 'ArrowRight':
        next = current + step * flip;
        break;
      case 'ArrowLeft':
        next = current - step * flip;
        break;
      case 'ArrowUp':
        next = current + step;
        break;
      case 'ArrowDown':
        next = current - step;
        break;
      case 'PageUp':
        next = current + big;
        break;
      case 'PageDown':
        next = current - big;
        break;
      case 'Home':
        next = min;
        break;
      case 'End':
        next = max;
        break;
      default:
        return;
    }
    e.preventDefault();
    if (this._set(thumb, next)) this._emit(SliderChangeEvent);
  }

  // --- Pointer drag ---

  private _onPointerDown(e: PointerEvent) {
    if (this.disabled || e.button !== 0) return;
    const base = e.currentTarget as HTMLElement;
    // A second finger does not take over the press in progress. The capture tells
    // a live press from one whose release never came (an `alert()`, say).
    if (this._drag && base.hasPointerCapture(this._drag.pointerId)) return;
    const raw = this._valueFromPointer(base, e);
    const thumb = this._nearestThumb(raw);
    const pressed = (e.target as Element).closest<HTMLElement>('.thumb');

    base.setPointerCapture(e.pointerId);
    this._drag = {
      pointerId: e.pointerId,
      thumb,
      // A thumb grabbed off its center keeps that distance, so it doesn't jump.
      offset: pressed ? raw - this._valueOf(thumb ?? 'min') : 0,
      start: this.values,
    };
    this._focusThumb(thumb ?? (pressed?.dataset.thumb as Thumb | undefined) ?? 'max');
    if (!pressed && thumb) this._set(thumb, raw);
  }

  private _onPointerMove(e: PointerEvent) {
    const drag = this._drag;
    if (drag?.pointerId !== e.pointerId) return;
    const target = this._valueFromPointer(e.currentTarget as HTMLElement, e) - drag.offset;
    if (!drag.thumb) {
      const next = this._snap(target);
      const shared = this._valueOf('min');
      if (next === shared) return;
      drag.thumb = next > shared ? 'max' : 'min';
      this._focusThumb(drag.thumb);
      this.requestUpdate();
    }
    this._set(drag.thumb, target);
  }

  private _onPointerUp(e: PointerEvent) {
    const drag = this._drag;
    if (drag?.pointerId !== e.pointerId) return;
    this._drag = null;
    if (this._serialize() !== drag.start.join(',')) this._emit(SliderChangeEvent);
  }

  /** The browser took the pointer over, to scroll the page: undo the press. */
  private _onPointerCancel(e: PointerEvent) {
    const drag = this._drag;
    if (drag?.pointerId !== e.pointerId) return;
    this._drag = null;
    if (this._serialize() === drag.start.join(',')) return;
    this._assign(drag.start);
    this._emit(SliderInputEvent);
  }

  /**
   * The thumb a press at `raw` moves. When both share a value, the side of the
   * press decides; null when the press is right on them.
   */
  private _nearestThumb(raw: number): Thumb | null {
    if (!this.range) return 'value';
    const [low, high] = this.values as [number, number];
    if (low === high) {
      const next = this._snap(raw);
      return next === low ? null : next > low ? 'max' : 'min';
    }
    return raw - low <= high - raw ? 'min' : 'max';
  }

  /** The value under the pointer, before it is brought onto a step. */
  private _valueFromPointer(base: HTMLElement, e: PointerEvent): number {
    const rect = base.getBoundingClientRect();
    // A thumb stays inside the slider: its center travels the length minus its
    // own box.
    const box = base.querySelector('.thumb')!.getBoundingClientRect();
    const vertical = this.orientation === 'vertical';
    const travel = vertical ? rect.height - box.height : rect.width - box.width;
    const distance = vertical
      ? // Increases upward: the bottom edge is the minimum.
        rect.bottom - e.clientY - box.height / 2
      : (this._isRtl() ? rect.right - e.clientX : e.clientX - rect.left) - box.width / 2;
    const { min, max } = this._bounds;
    return min + (travel > 0 ? distance / travel : 0) * (max - min);
  }

  /**
   * The browser's own answer to a press would take the focus off the thumb, and
   * select the text the pointer is dragged over.
   */
  private _onMouseDown(e: MouseEvent) {
    e.preventDefault();
  }

  /** The slider's own direction, inherited from the page or set with `dir`. */
  private _isRtl() {
    return this.matches(':dir(rtl)');
  }

  private _focusThumb(thumb: Thumb) {
    this.shadowRoot
      ?.querySelector<HTMLElement>(`.thumb[data-thumb="${thumb}"]`)
      ?.focus({ preventScroll: true });
  }

  // --- Render ---

  private _renderThumb(thumb: Thumb, ariaLabel: string) {
    const v = this._valueOf(thumb);
    const { min, max } = this._bounds;
    return html`<span
      class="thumb"
      part="thumb"
      data-thumb=${thumb}
      role="slider"
      tabindex=${this.disabled ? -1 : 0}
      aria-label=${ariaLabel || nothing}
      aria-valuemin=${thumb === 'max' ? this._valueOf('min') : min}
      aria-valuemax=${thumb === 'min' ? this._valueOf('max') : max}
      aria-valuenow=${v}
      aria-valuetext=${this.valueFormatter ? this._format(v) : nothing}
      aria-orientation=${this.orientation}
      aria-disabled=${this.disabled ? 'true' : nothing}
      aria-invalid=${this._flaggedInvalid ? 'true' : nothing}
      ?data-active=${this._drag?.thumb === thumb}
      style="--_pos:${this._ratio(v)}"
      @keydown=${(e: KeyboardEvent) => this._onKeyDown(thumb, e)}
    >
      ${
        this.withTooltip
          ? html`<span
              class="tooltip"
              part="tooltip"
              aria-hidden="true"
              >${this._format(v)}</span
            >`
          : nothing
      }
    </span>`;
  }

  override render() {
    const [low, high] = this.values as [number, number?];
    const thumbLabel = (term: 'rangeMinimum' | 'rangeMaximum') =>
      this.label ? `${this.label} ${this._localize.term(term)}` : this._localize.term(term);

    return html`
      <div
        class="base"
        part="slider"
        role=${this.range ? 'group' : nothing}
        aria-label=${(this.range && this.label) || nothing}
        aria-disabled=${this.range && this.disabled ? 'true' : nothing}
        @pointerdown=${this._onPointerDown}
        @pointermove=${this._onPointerMove}
        @pointerup=${this._onPointerUp}
        @pointercancel=${this._onPointerCancel}
        @mousedown=${this._onMouseDown}
      >
        <div
          class="track"
          part="track"
        >
          <div
            class="indicator"
            part="indicator"
            style="--_start:${this._ratio(low)};--_end:${this._ratio(high ?? low)}"
          ></div>
        </div>
        ${
          this.range
            ? html`${this._renderThumb('min', thumbLabel('rangeMinimum'))}${this._renderThumb(
                'max',
                thumbLabel('rangeMaximum'),
              )}`
            : this._renderThumb('value', this.label)
        }
      </div>
    `;
  }
}

// Types `addEventListener('input' | 'change', …)` on this element (the global
// event map can't be augmented for the colliding names). See number-input.ts
// for the full rationale.
export interface Slider {
  addEventListener<K extends keyof SliderEventMap>(
    type: K,
    listener: (this: Slider, ev: SliderEventMap[K]) => void,
    options?: boolean | AddEventListenerOptions,
  ): void;
  addEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject,
    options?: boolean | AddEventListenerOptions,
  ): void;
  removeEventListener<K extends keyof SliderEventMap>(
    type: K,
    listener: (this: Slider, ev: SliderEventMap[K]) => void,
    options?: boolean | EventListenerOptions,
  ): void;
  removeEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject,
    options?: boolean | EventListenerOptions,
  ): void;
}
