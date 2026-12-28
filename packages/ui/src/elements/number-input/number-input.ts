import { property } from 'lit/decorators.js';
import { LuxenElement } from '../../shared/luxen-element.js';
import { LocalizeController } from '../../shared/localize.js';
import { cls, uniqueId } from '../../registry.js';
import { NumberInputChangeEvent } from './events.js';
export { NumberInputChangeEvent } from './events.js';

export type NumberInputSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

/** Delay before a button held down starts repeating, then between two steps. */
const HOLD_DELAY = 400;
const HOLD_INTERVAL = 60;

/** The announced value is emptied after this delay, so the same one can be announced again. */
const ANNOUNCEMENT_LIFETIME = 2000;

/** A step up (1) or down (-1). */
type Direction = 1 | -1;

/** The number an attribute holds, or `undefined` when it is absent or not a number. */
function parse(attribute: string): number | undefined {
  const value = attribute.trim() === '' ? NaN : Number(attribute);
  return Number.isFinite(value) ? value : undefined;
}

let warnedRemovedAttributes = false;

/**
 * Attributes removed from the host. A page that still sets them would silently
 * show the default icons or lose its limits: say it once.
 */
function warnRemovedAttributes(el: HTMLElement) {
  if (warnedRemovedAttributes) return;
  const has = (...names: string[]) => names.some((name) => el.hasAttribute(name));
  const icons = has('decrement-icon', 'increment-icon');
  const limits = has('min', 'max', 'step');
  if (!icons && !limits) return;
  warnedRemovedAttributes = true;
  // eslint-disable-next-line no-console
  console.warn(
    [
      icons &&
        `<${el.localName}>: the decrement-icon and increment-icon attributes were removed. ` +
          `Set the --decrement-icon / --increment-icon CSS custom properties to a url() instead.`,
      limits &&
        `<${el.localName}>: the min, max and step attributes were removed. ` +
          `Set them on the inner <input> instead.`,
    ]
      .filter(Boolean)
      .join('\n'),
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
 * @event change - Fired when a new value is committed: a step from a button (once, on release, when the button is held
 *   down) or from `increment()` / `decrement()`, or a typed value when the field loses focus or `Enter` is pressed.
 *   Bubbles. Properties: `value: number`, `NaN` when the field is empty. The inner `<input>` fires its own `change`
 *   too, for a binding on it (`v-model.lazy`); that one does not leave the element.
 * @event input - The inner `<input>`'s own event, which bubbles through the element: fired as the user types, on each
 *   step from the buttons or from `increment()` / `decrement()` (as the browser's own spinner does), and when a typed
 *   value out of range is brought back to `min` or `max`. A binding on the input (`v-model`, `onChange`) follows every
 *   step. Bubbles. Not cancelable. Read the value from the input.
 *
 * @cssproperty [--width=auto] - Width of the number input, buttons included. By default the field grows with its value;
 *   set a width to keep it fixed, or for browsers without `field-sizing`, where the field shows about three digits.
 * @cssproperty [--border-color=var(--l-form-control-border-color)] - Edge color of the number input container (default and pill appearances) and of each button (rounded appearance).
 * @cssproperty [--border-radius=var(--l-form-control-border-radius)] - Border radius of the number input container (default appearance).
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

  /**
   * The number in the field, `NaN` when it is empty. Setting it updates the field, the buttons and the roller, and
   * fires no event, like a native input; `NaN` empties the field. For the starting value, use the input's `value`
   * attribute.
   */
  // `noAccessor`: the setter refreshes by itself, so no Lit update is needed.
  @property({ attribute: false, noAccessor: true })
  get value(): number {
    return this._field?.valueAsNumber ?? this._pendingValue ?? NaN;
  }
  set value(value: number) {
    const field = this._field;
    if (!field) {
      this._pendingValue = value;
      return;
    }
    // Never `field.value = …`: see `_writeValue`.
    field.valueAsNumber = Number.isFinite(value) ? value : NaN;
    this._refresh();
  }

  /** Control size. */
  @property({ reflect: true })
  size: NumberInputSize = 'md';

  /** Enable the animated number roller overlay. */
  @property({ type: Boolean, reflect: true, attribute: 'with-roller' })
  withRoller = false;

  private _input: HTMLInputElement | null = null;
  private _decrementBtn: HTMLButtonElement | null = null;
  private _incrementBtn: HTMLButtonElement | null = null;
  private _valueWrapper: HTMLDivElement | null = null;
  private _trackDisplay: HTMLDivElement | null = null;
  private _track: HTMLDivElement | null = null;
  private _status: HTMLSpanElement | null = null;
  /** Watches for a late input, then for the input's attributes. */
  private _observer: MutationObserver | null = null;
  /** Where the input's `reset` event is heard: the document or a shadow root. */
  private _root: Node | null = null;

  /** A `value` set before the input is there. */
  private _pendingValue: number | undefined;
  private _ownsInputMode = false;
  /** Detached twin of the input, on which a step is tried. */
  private _probe: HTMLInputElement | null = null;

  /** The value the roller shows. */
  private _shown = '';
  /** Which way the roller slides to its next value; it jumps when unset. */
  private _slide: Direction | undefined;
  private _refreshTimer = 0;
  private _statusTimer = 0;

  // A button held down: its timer, whether it has repeated, and when it was
  // released, to ignore the click that follows.
  private _holdTimer = 0;
  private _holdSteps = 0;
  private _releasedAt = -Infinity;

  override connectedCallback() {
    super.connectedCallback();
    if (this._setup()) return;
    // The input is not there yet: the element upgraded mid-parse, or a framework
    // adds its children later. Not requestAnimationFrame, suspended in a hidden tab.
    this._observer = new MutationObserver(() => {
      if (this.querySelector('input[type="number"]')) this._setup();
    });
    this._observer.observe(this, { childList: true, subtree: true });
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this._teardown();
  }

  override updated() {
    // Every update refreshes the button names too: the localize controller asks
    // for one when <html lang> changes.
    this._refresh();
  }

  /** Decrease the value by one step. */
  decrement() {
    if (this._step(-1)) this._commit();
  }

  /** Increase the value by one step. */
  increment() {
    if (this._step(1)) this._commit();
  }

  /** The input, also while the element is out of the page. */
  private get _field(): HTMLInputElement | null {
    return this._input ?? this.querySelector<HTMLInputElement>('input[type="number"]');
  }

  // --- Setup / Teardown ---

  /** @returns false when the input is not there yet. */
  private _setup(): boolean {
    if (this._input) return true;
    const input = this.querySelector<HTMLInputElement>('input[type="number"]');
    if (!input) return false;
    this._input = input;
    this._observer?.disconnect();
    warnRemovedAttributes(this);

    // Wrap input in value container
    this._valueWrapper = document.createElement('div');
    this._valueWrapper.className = cls('number-input-value');
    input.replaceWith(this._valueWrapper);
    this._valueWrapper.append(input);

    if (this.withRoller) this._buildTrack();

    this._status = document.createElement('span');
    this._status.className = cls('number-input-status');
    this._status.setAttribute('aria-live', 'polite');
    this._valueWrapper.append(this._status);

    this._decrementBtn = this._createButton('decrement', -1);
    this._incrementBtn = this._createButton('increment', 1);
    this._valueWrapper.before(this._decrementBtn);
    this._valueWrapper.after(this._incrementBtn);

    input.addEventListener('input', this._refresh);
    input.addEventListener('change', this._onInputChange);
    // Capture: a typed value is brought back in range before any listener on the
    // input reads it.
    this.addEventListener('change', this._clampTypedValue, true);
    // A value set by script fires no event: catch up when the user gets here.
    this.addEventListener('pointerenter', this._refresh);
    this.addEventListener('focusin', this._refresh);
    this._root = this.getRootNode();
    this._root.addEventListener('reset', this._onReset);
    window.addEventListener('blur', this._endHold);

    if (this._pendingValue !== undefined) {
      this.value = this._pendingValue;
      this._pendingValue = undefined;
    }

    this._observer = new MutationObserver(this._refresh);
    this._observer.observe(input, {
      attributes: true,
      attributeFilter: [
        'disabled',
        'readonly',
        'min',
        'max',
        'step',
        'value',
        'id',
        'aria-label',
        'aria-labelledby',
        'aria-describedby',
      ],
    });

    this._refresh();
    // Again once the framework is done mounting: Vue's `v-model` writes the value then.
    this._refreshSoon();
    return true;
  }

  private _teardown() {
    this._endHold();
    clearTimeout(this._refreshTimer);
    clearTimeout(this._statusTimer);
    this._observer?.disconnect();
    this._observer = null;
    this.removeEventListener('change', this._clampTypedValue, true);
    this.removeEventListener('pointerenter', this._refresh);
    this.removeEventListener('focusin', this._refresh);
    this._root?.removeEventListener('reset', this._onReset);
    this._root = null;
    window.removeEventListener('blur', this._endHold);

    if (this._input) {
      this._input.removeEventListener('input', this._refresh);
      this._input.removeEventListener('change', this._onInputChange);
      if (this._ownsInputMode) this._input.removeAttribute('inputmode');
      // Restore input to direct child
      this._valueWrapper?.replaceWith(this._input);
    }
    this._ownsInputMode = false;
    this._decrementBtn?.remove();
    this._incrementBtn?.remove();

    this._input = null;
    this._decrementBtn = null;
    this._incrementBtn = null;
    this._valueWrapper = null;
    this._trackDisplay = null;
    this._track = null;
    this._status = null;
    this._shown = '';
  }

  // --- DOM helpers ---

  /**
   * An empty button: its icon is a CSS mask (`--decrement-icon` /
   * `--increment-icon`, see number-input/_base.css), painted in the button's
   * color — no icon element, no network request.
   */
  private _createButton(name: 'decrement' | 'increment', direction: Direction): HTMLButtonElement {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = cls(`number-input-${name}`);
    btn.addEventListener('click', (event) => this._onClick(event, direction));
    btn.addEventListener('pointerdown', (event) => this._startHold(event, direction));
    btn.addEventListener('pointerup', this._endHold);
    btn.addEventListener('pointercancel', this._endHold);
    btn.addEventListener('pointerleave', this._endHold);
    // A long press would open the context menu on touch.
    btn.addEventListener('contextmenu', (event) => {
      if (this._holdTimer) event.preventDefault();
    });
    return btn;
  }

  private _buildTrack() {
    this._trackDisplay = document.createElement('div');
    this._trackDisplay.className = cls('number-input-track-display');

    this._track = document.createElement('div');
    this._track.className = cls('number-input-track');
    this._track.setAttribute('aria-hidden', 'true');

    this._trackDisplay.append(this._track);
    this._valueWrapper?.append(this._trackDisplay);
  }

  // --- Constraints ---

  /**
   * The digits-only keyboard has no minus sign and no decimal separator on iOS:
   * ask for it only when neither can be needed, and never over the author's own.
   */
  private _updateInputMode(input: HTMLInputElement) {
    if (input.hasAttribute('inputmode') && !this._ownsInputMode) return;
    const wholeSteps =
      input.step.toLowerCase() !== 'any' && Number.isInteger(parse(input.step) ?? 1);
    this._ownsInputMode = wholeSteps && (parse(input.min) ?? -1) >= 0;
    if (this._ownsInputMode) input.inputMode = 'numeric';
    else input.removeAttribute('inputmode');
  }

  // --- Value ---

  /**
   * The value one step away, or the current one when there is none. The browser
   * does the math on a detached twin, so decimals, `min`, `max` and the values
   * `step` allows all follow the native spinner.
   */
  private _next(direction: Direction): string {
    const input = this._input!;
    const probe = (this._probe ??= Object.assign(document.createElement('input'), {
      type: 'number',
    }));
    const anyStep = input.step.toLowerCase() === 'any';
    probe.min = input.min;
    probe.max = input.max;
    probe.step = anyStep ? '' : input.step;
    // Without `min`, steps are counted from the `value` attribute.
    probe.defaultValue = input.defaultValue;
    probe.value = input.value;

    const min = parse(input.min) ?? -Infinity;
    const max = parse(input.max) ?? Infinity;
    if (anyStep) {
      // stepUp() throws on `any`. Browsers' own spinners step by 1.
      const current = parse(input.value) ?? 0;
      const target = Math.min(Math.max(Number((current + direction).toPrecision(15)), min), max);
      if ((target - current) * direction > 0) probe.valueAsNumber = target;
    } else if (direction > 0) probe.stepUp();
    else probe.stepDown();

    // An empty field counts as 0. When the whole range is on the other side of
    // 0, the step goes nowhere: start from the nearest limit.
    if (probe.value === '') {
      const limit = direction > 0 ? max : min;
      if (Number.isFinite(limit)) probe.valueAsNumber = limit;
    }
    return probe.value;
  }

  /** Move the value by one step. @returns false when it stays the same. */
  private _step(direction: Direction, animate = true): boolean {
    if (!this._input) return false;
    const next = this._next(direction);
    if (next === this._input.value) return false;
    // Read by the refresh that the `input` event triggers.
    this._slide = animate ? direction : undefined;
    this._writeValue(Number(next));
    this._slide = undefined;
    return true;
  }

  /**
   * Set the field's value and fire `input` on the field, as the browser's own
   * spinner does: a value set by script fires no event, so a binding on the
   * input itself would keep the old one.
   *
   * Write `valueAsNumber`, never `value`: React shadows `value` on the input to
   * note scripted writes, then skips `onChange` for a value it already noted.
   */
  private _writeValue(val: number) {
    if (!this._input) return;
    this._input.valueAsNumber = val;
    this._input.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
  }

  /** Fire `change` on the input; `_onInputChange` turns it into the host's typed one. */
  private _commit() {
    this._input?.dispatchEvent(new Event('change', { bubbles: true }));
  }

  // --- Refresh ---

  /** Bring the buttons, the roller and the keyboard hint in line with the input. */
  private _refresh = () => {
    if (!this._input) return;
    this._refreshButtons();
    this._updateInputMode(this._input);
    this._updateTrack();
  };

  private _refreshSoon() {
    clearTimeout(this._refreshTimer);
    this._refreshTimer = window.setTimeout(this._refresh, 0);
  }

  private _refreshButtons() {
    const input = this._input;
    if (!input || !this._decrementBtn || !this._incrementBtn) return;
    input.id ||= uniqueId('number-input');
    const field = this._fieldName(input);
    const inert = input.disabled || input.readOnly;

    for (const [btn, direction, action] of [
      [this._decrementBtn, -1, this._localize.term('decreaseValue')],
      [this._incrementBtn, 1, this._localize.term('increaseValue')],
    ] as const) {
      btn.disabled = inert;
      // `aria-disabled` at a limit, not `disabled`: a button that disables itself
      // while focused drops the keyboard focus to the page.
      const atLimit = !inert && this._next(direction) === input.value;
      if (atLimit) btn.setAttribute('aria-disabled', 'true');
      else btn.removeAttribute('aria-disabled');
      btn.setAttribute('aria-label', field ? `${action}, ${field}` : action);
      btn.setAttribute('aria-controls', input.id);
    }
  }

  /** The field's label, to tell its buttons from those of the next number input. */
  private _fieldName(input: HTMLInputElement): string {
    const root = input.getRootNode() as Document | ShadowRoot;
    const ids = input.getAttribute('aria-labelledby')?.split(/\s+/) ?? [];
    const referenced = ids.map((id) => (id && root.getElementById?.(id)?.textContent) || '');
    const labels = [...(input.labels ?? [])]
      .filter((label) => !label.contains(input))
      .map((label) => label.textContent ?? '');
    const name =
      referenced.join(' ').trim() || input.getAttribute('aria-label')?.trim() || labels.join(' ');
    return name.replace(/\s+/g, ' ').trim();
  }

  // --- Track ---

  /**
   * Show the input's value in the roller. On a step, the previous number slides
   * out as the new one slides in; only these two are rendered.
   */
  private _updateTrack() {
    if (!this._track || !this._input) return;
    const value = this._input.value;
    const previous = this._shown;
    if (value === previous) return;
    this._shown = value;

    const slide = previous === '' || value === '' ? undefined : this._slide;
    const rows = slide ? [previous, value] : [value];
    if (slide === -1) rows.reverse();
    // An empty field has no row: the input shows through, with its placeholder.
    this._track.replaceChildren(
      ...rows.filter(Boolean).map((text) => {
        const row = document.createElement('div');
        row.textContent = text;
        return row;
      }),
    );

    const first = '0 0';
    const last = '0 calc(-1 * var(--_row-height, var(--_button-size)))';
    this._track.style.transition = 'none';
    this._track.style.translate = slide === -1 ? last : first;
    // oxlint-disable-next-line typescript/no-meaningless-void-operator -- the read forces a reflow; `void` marks it as deliberate.
    void this._track.offsetHeight;
    this._track.style.transition = '';
    this._track.style.translate = slide === 1 ? last : first;
  }

  // --- Button presses ---

  private _onClick(event: MouseEvent, direction: Direction) {
    // The click that ends a long press: its steps are already made. A click from
    // the keyboard has a `detail` of 0.
    if (event.detail > 0 && event.timeStamp - this._releasedAt < 500) return;
    if (!this._step(direction)) return;
    this._commit();
    this._announce();
  }

  private _startHold(event: PointerEvent, direction: Direction) {
    this._endHold();
    this._releasedAt = -Infinity;
    // Control + click opens the context menu on macOS.
    if (event.button !== 0 || event.ctrlKey || !event.isPrimary) return;
    const repeat = () => {
      const inert = !this._input || this._input.disabled || this._input.readOnly;
      if (inert || !this._step(direction, false)) return;
      this._holdSteps++;
      this._holdTimer = window.setTimeout(repeat, HOLD_INTERVAL);
    };
    this._holdTimer = window.setTimeout(repeat, HOLD_DELAY);
  }

  private _endHold = (event?: Event) => {
    clearTimeout(this._holdTimer);
    this._holdTimer = 0;
    if (!this._holdSteps) return;
    this._holdSteps = 0;
    this._releasedAt = event?.timeStamp ?? -Infinity;
    this._commit();
    this._announce();
  };

  /** Say the new value: the focus is on the button, so nothing else would. */
  private _announce() {
    if (!this._status || !this._input) return;
    clearTimeout(this._statusTimer);
    this._status.textContent = this._input.value;
    this._statusTimer = window.setTimeout(() => {
      if (this._status) this._status.textContent = '';
    }, ANNOUNCEMENT_LIFETIME);
  }

  // --- Event handlers ---

  private _onReset = (event: Event) => {
    // The event comes before the reset itself.
    if (event.target === this._input?.form) this._refreshSoon();
  };

  /** Bring a typed value out of range back to the closest value allowed. */
  private _clampTypedValue = (event: Event) => {
    const input = this._input;
    if (!input || event.target !== input) return;
    const min = parse(input.min) ?? -Infinity;
    const max = parse(input.max) ?? Infinity;
    const value = input.valueAsNumber;
    if (value < min) this._writeValue(min);
    else if (value > max) {
      input.valueAsNumber = max;
      // `max` may not be a whole number of steps away: take the step below.
      if (input.validity.stepMismatch) input.stepDown();
      input.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    }
  };

  private _onInputChange = (e: Event) => {
    if (!this._input) return;
    // Swallow the inner <input>'s native `change` so the host emits a single,
    // typed `change` (NumberInputChangeEvent) rather than two events — the native
    // one bubbles through the light-DOM host alongside our own.
    e.stopPropagation();
    this._refresh();
    this.dispatchEvent(new NumberInputChangeEvent(this._input.valueAsNumber));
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
