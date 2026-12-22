import { property } from 'lit/decorators.js';
import { LuxenElement } from '../../shared/luxen-element.js';
import { LocalizeController } from '../../shared/localize.js';
import { cls } from '../../registry.js';
import { NumberInputChangeEvent } from './events.js';
export { NumberInputChangeEvent } from './events.js';

export type NumberInputSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

let warnedIconAttributes = false;

/**
 * `decrement-icon` / `increment-icon` were removed for the `--decrement-icon` /
 * `--increment-icon` CSS custom properties. An upgraded page that still sets
 * them would silently show the default icons: say it once.
 */
function warnRemovedIconAttributes(el: HTMLElement) {
  if (warnedIconAttributes) return;
  if (!el.hasAttribute('decrement-icon') && !el.hasAttribute('increment-icon')) return;
  warnedIconAttributes = true;
  // eslint-disable-next-line no-console
  console.warn(
    `<${el.localName}>: the decrement-icon and increment-icon attributes were removed. ` +
      `Set the --decrement-icon / --increment-icon CSS custom properties to a url() instead.`,
  );
}

interface NumberInputEventMap {
  change: NumberInputChangeEvent;
}

/**
 * @summary Sets a number by typing it or by stepping it up and down.
 *
 * A number field that enhances a native `<input type="number">` with
 * decrement/increment buttons and an optional animated number track.
 *
 * @link https://www.nngroup.com/articles/input-steppers/
 *
 * @example
 * ```html
 * <l-number-input>
 *   <input type="number" min="0" max="10" value="5" />
 * </l-number-input>
 * ```
 *
 * @event change - Fired when the value changes. Bubbles. Properties: `value: number`.
 * @event input - The inner `<input>`'s own event, which bubbles through the element: fired as the user types, on each
 *   step from the buttons or from `increment()` / `decrement()` (as the browser's own spinner does), and when a typed
 *   value out of range is brought back to `min` or `max`. A binding on the input (`v-model`, `onChange`) follows every
 *   step. Bubbles. Not cancelable. Read the value from the input.
 *
 * @cssproperty --border-color - Edge color of the number input container (default and pill appearances) and of each button (rounded appearance). Defaults to `--l-color-border`.
 * @cssproperty --border-radius - Border radius of the number input container (default appearance). Defaults to `--radius-md`.
 * @cssproperty [--decrement-icon=var(--l-icon-decrement)] - Decrement button icon, as a `url()`. Masked, so its color comes from the
 *   button. Re-skin `--l-icon-decrement` on `:root` to change every number input at once.
 * @cssproperty [--increment-icon=var(--l-icon-increment)] - Increment button icon, as a `url()`. Masked, so its color comes from the
 *   button. Re-skin `--l-icon-increment` on `:root` to change every number input at once.
 * @cssClass .l-number-input-decrement - The generated decrement button.
 * @cssClass .l-number-input-increment - The generated increment button.
 *
 * @customElement l-number-input
 */
// oxlint-disable-next-line typescript/no-unsafe-declaration-merging -- typed addEventListener overloads merged below; no uninitialized properties.
export class NumberInput extends LuxenElement {
  private _localize = new LocalizeController(this);

  override createRenderRoot() {
    return this;
  }

  /** Minimum allowed value. Falls back to the input's `min` attribute. */
  @property({ type: Number })
  min?: number;

  /** Maximum allowed value. Falls back to the input's `max` attribute. */
  @property({ type: Number })
  max?: number;

  /** Step increment. Falls back to the input's `step` attribute. */
  @property({ type: Number })
  step?: number;

  /** Control size. */
  @property({ reflect: true })
  size: NumberInputSize = 'md';

  /** Enable the animated number roller overlay. */
  @property({ type: Boolean, reflect: true, attribute: 'with-roller' })
  withRoller = false;

  private _initialized = false;
  private _setupTimer = 0;
  private _input: HTMLInputElement | null = null;
  private _decrementBtn: HTMLButtonElement | null = null;
  private _incrementBtn: HTMLButtonElement | null = null;
  private _valueWrapper: HTMLDivElement | null = null;
  private _trackDisplay: HTMLDivElement | null = null;
  private _track: HTMLDivElement | null = null;
  private _observer: MutationObserver | null = null;
  private _skipTransition = false;

  override connectedCallback() {
    super.connectedCallback();
    // Children may not be parsed yet when the element upgrades mid-parse: try
    // synchronously, then retry once on a macrotask. setTimeout, not rAF — rAF
    // is suspended in hidden documents, so the element would stay inert there.
    if (!this._trySetup()) {
      this._setupTimer = window.setTimeout(() => this._trySetup(), 0);
    }
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    clearTimeout(this._setupTimer);
    this._teardown();
  }

  /** @returns true when setup ran or was already done; false to schedule a retry. */
  private _trySetup(): boolean {
    if (this._initialized || !this.isConnected) return true;
    if (!this.querySelector('input[type="number"]')) return false;
    this._setup();
    return true;
  }

  override updated(changed: Map<string, unknown>) {
    if (!this._input) return;

    if (changed.has('min') || changed.has('max') || changed.has('step')) {
      this._syncConstraints();
      this._updateButtonStates();
    }

    // Button labels are set imperatively in _setup() (outside any render), so
    // re-apply them on every update to track a language change (the localize
    // controller calls requestUpdate when <html lang> changes).
    this._decrementBtn?.setAttribute('aria-label', this._localize.term('decreaseValue'));
    this._incrementBtn?.setAttribute('aria-label', this._localize.term('increaseValue'));
  }

  /** Decrease the value by one step. */
  decrement() {
    if (!this._input) return;
    const { min, step } = this._getConstraints();
    const newVal = Math.max(this._input.valueAsNumber - step, min);
    this._applyValue(newVal);
  }

  /** Increase the value by one step. */
  increment() {
    if (!this._input) return;
    const { max, step } = this._getConstraints();
    const newVal = Math.min(this._input.valueAsNumber + step, max);
    this._applyValue(newVal);
  }

  // --- Setup / Teardown ---

  private _setup() {
    this._input = this.querySelector('input[type="number"]');
    if (!this._input) return;
    this._initialized = true;
    warnRemovedIconAttributes(this);

    this._input.inputMode = 'numeric';

    // Wrap input in value container
    this._valueWrapper = document.createElement('div');
    this._valueWrapper.className = cls('number-input-value');
    this._input.replaceWith(this._valueWrapper);
    this._valueWrapper.appendChild(this._input);

    // Inject track overlay
    if (this.withRoller) {
      this._buildTrack();
    }

    // Create buttons
    this._decrementBtn = this._createButton('decrement', this._localize.term('decreaseValue'));
    this._incrementBtn = this._createButton('increment', this._localize.term('increaseValue'));

    this._valueWrapper.before(this._decrementBtn);
    this._valueWrapper.after(this._incrementBtn);

    // Events
    this._decrementBtn.addEventListener('click', this._onDecrement);
    this._incrementBtn.addEventListener('click', this._onIncrement);
    this._input.addEventListener('change', this._onInputChange);

    // Observe disabled attribute on input
    this._observer = new MutationObserver(() => this._updateButtonStates());
    this._observer.observe(this._input, { attributes: true, attributeFilter: ['disabled'] });

    this._syncConstraints();
    this._updateButtonStates();
    this._updateTrack();
  }

  private _teardown() {
    this._decrementBtn?.removeEventListener('click', this._onDecrement);
    this._incrementBtn?.removeEventListener('click', this._onIncrement);
    this._input?.removeEventListener('change', this._onInputChange);
    this._observer?.disconnect();

    // Restore input to direct child
    if (this._input && this._valueWrapper) {
      this._valueWrapper.replaceWith(this._input);
    }
    this._decrementBtn?.remove();
    this._incrementBtn?.remove();

    this._input = null;
    this._decrementBtn = null;
    this._incrementBtn = null;
    this._valueWrapper = null;
    this._trackDisplay = null;
    this._track = null;
    this._observer = null;
    this._initialized = false;
  }

  // --- DOM helpers ---

  /**
   * An empty button: its icon is a CSS mask (`--decrement-icon` /
   * `--increment-icon`, see number-input/_base.css), painted in the button's
   * color — no icon element, no network request.
   */
  private _createButton(name: 'decrement' | 'increment', label: string): HTMLButtonElement {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = cls(`number-input-${name}`);
    btn.setAttribute('aria-label', label);
    return btn;
  }

  private _buildTrack() {
    if (!this._valueWrapper) return;

    this._trackDisplay = document.createElement('div');
    this._trackDisplay.className = cls('number-input-track-display');

    this._track = document.createElement('div');
    this._track.className = cls('number-input-track');
    this._track.setAttribute('aria-hidden', 'true');

    this._rebuildTrackNumbers();
    this._trackDisplay.appendChild(this._track);
    this._valueWrapper.appendChild(this._trackDisplay);
  }

  private _rebuildTrackNumbers() {
    if (!this._track) return;

    const { min, max, step } = this._getConstraints();
    const effectiveMax = Number.isFinite(max) ? max : (this._input?.valueAsNumber ?? 0) + 100;

    this._track.innerHTML = '';
    for (let i = min; i <= effectiveMax; i += step) {
      const div = document.createElement('div');
      div.textContent = String(i);
      this._track.appendChild(div);
    }
  }

  // --- Constraints ---

  private _getConstraints() {
    const min = this.min ?? (Number(this._input?.getAttribute('min')) || 0);
    const max =
      this.max ??
      (this._input?.hasAttribute('max') ? Number(this._input.getAttribute('max')) : Infinity);
    const step = this.step ?? (Number(this._input?.getAttribute('step')) || 1);
    return { min, max, step };
  }

  private _syncConstraints() {
    if (!this._input) return;
    const { min, max, step } = this._getConstraints();

    this._input.min = String(min);
    if (Number.isFinite(max)) this._input.max = String(max);
    this._input.step = String(step);

    this._rebuildTrackNumbers();
    this._updateTrack();
  }

  // --- Value ---

  private _applyValue(val: number) {
    if (!this._input) return;
    this._writeValue(val);
    this._updateButtonStates();
    this._updateTrack();
    this.dispatchEvent(new NumberInputChangeEvent(val));
  }

  /**
   * Set the field's value and, when that changes it, fire `input` on the field
   * as the browser's own spinner does: a value set by script fires no event, so
   * a binding on the input itself would keep the old one.
   *
   * Write `valueAsNumber`, never `value`: React shadows `value` on the input to
   * note scripted writes, then skips `onChange` for a value it already noted.
   */
  private _writeValue(val: number) {
    if (!this._input) return;
    const previous = this._input.value;
    this._input.valueAsNumber = val;
    if (this._input.value === previous) return;
    this._input.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
  }

  // --- Track ---

  private _updateTrack() {
    if (!this._track) return;

    const { min, step } = this._getConstraints();
    const value = this._input?.valueAsNumber ?? min;
    const offset = (min - value) / step;

    this._track.style.translate = `0 calc(${offset} * var(--_button-size))`;

    if (this._skipTransition) {
      this._track.style.transition = 'none';
      // oxlint-disable-next-line typescript/no-meaningless-void-operator -- the read forces a reflow; `void` marks it as deliberate.
      void this._track.offsetHeight;
      this._track.style.transition = '';
      this._skipTransition = false;
    }
  }

  // --- Button states ---

  private _updateButtonStates() {
    if (!this._input || !this._decrementBtn || !this._incrementBtn) return;

    const { min, max } = this._getConstraints();
    const value = this._input.valueAsNumber;
    const disabled = this._input.disabled;

    this._decrementBtn.disabled = disabled || value <= min;
    this._incrementBtn.disabled = disabled || value >= max;
  }

  // --- Event handlers ---

  private _onDecrement = () => this.decrement();
  private _onIncrement = () => this.increment();

  private _onInputChange = (e: Event) => {
    if (!this._input) return;
    // Swallow the inner <input>'s native `change` so the host emits a single,
    // typed `change` (NumberInputChangeEvent) rather than two events — the native
    // one bubbles through the light-DOM host alongside our own.
    e.stopPropagation();

    const { min, max } = this._getConstraints();
    const clamped = Math.min(Math.max(this._input.valueAsNumber, min), max);
    this._writeValue(clamped);

    this._skipTransition = true;
    this._updateButtonStates();
    this._updateTrack();
    this.dispatchEvent(new NumberInputChangeEvent(clamped));
  };
}

// Types `addEventListener('change', …)` as `NumberInputChangeEvent` on this element
// (the global event map can't be augmented for the colliding name `change`).
// See the SegmentedControl interface in segmented-control.ts for the full rationale and the gotchas.
export interface NumberInput {
  addEventListener<K extends keyof NumberInputEventMap>(
    type: K,
    listener: (this: NumberInput, ev: NumberInputEventMap[K]) => void,
    options?: boolean | AddEventListenerOptions,
  ): void;
  addEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject,
    options?: boolean | AddEventListenerOptions,
  ): void;
  removeEventListener<K extends keyof NumberInputEventMap>(
    type: K,
    listener: (this: NumberInput, ev: NumberInputEventMap[K]) => void,
    options?: boolean | EventListenerOptions,
  ): void;
  removeEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject,
    options?: boolean | EventListenerOptions,
  ): void;
}
