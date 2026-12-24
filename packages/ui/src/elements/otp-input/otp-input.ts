import { property } from 'lit/decorators.js';
import { LuxenElement } from '../../shared/luxen-element.js';
import { cls } from '../../registry.js';
import { OtpCompleteEvent } from './events.js';
export { OtpCompleteEvent } from './events.js';

export type OtpInputSize = 'sm' | 'md' | 'lg';

const DEFAULT_DIGITS = 6;

/**
 * Enhances a child `<input>` with visual digit cells.
 *
 * The input stays where the page wrote it, transparent and laid over the cells:
 * it takes the focus, the keyboard, the paste and the autofill. The cells are
 * drawings that mirror its value and its selection.
 *
 * @summary Enters a one-time passcode, such as a sign-in code sent by email or text message.
 *
 * Visual digit cells drawn over a hidden native input.
 * @customElement l-otp-input
 *
 * @event complete - Fired when the user fills the last cell, by typing, pasting or autofill, and again when they change a complete code. Not fired by a value set in a script. Bubbles. Not cancelable. Properties: `value: string`.
 *
 * @cssproperty --cell-size - Cell width and height, border included (default: 2.75rem). The digit scales with it; the cells get narrower, down to 24px, when the row lacks room.
 * @cssproperty --cell-gap - Space between cells (default: 0.5rem).
 * @cssproperty --cell-background-color - Cell background color (default: a faint ink tint over `--l-form-control-background-color`).
 * @cssproperty --cell-border-color - Cell border color (default: `var(--l-form-control-border-color)`).
 * @cssproperty --cell-border-radius - Cell border-radius (default: `var(--l-form-control-border-radius)`, like the other text fields).
 * @cssproperty --cell-focus-color - Border, stroke and halo color of the active (focused) cell. Defaults to `--l-focus-ring-color`.
 * @cssproperty --cell-focus-halo - `box-shadow` of the active cell (defaults to the text-field focus halo, `--l-form-control-focus-halo-width` wide; set to `none` to disable).
 * @cssClass .l-otp-input-cell - A generated cell. Style its typography here.
 * @cssClass .l-otp-input-separator - The generated separator.
 */
export class OtpInput extends LuxenElement {
  override createRenderRoot() {
    return this;
  }

  /** Number of digits in the code. A `maxlength` on the input wins over it. */
  @property({ type: Number })
  digits = DEFAULT_DIGITS;

  /** Cell size. */
  @property({ reflect: true })
  size: OtpInputSize = 'md';

  /** Position after which to insert a visual separator (e.g., 3 for a 3-3 grouping). */
  @property({ type: Number, reflect: true, attribute: 'separator-after' })
  separatorAfter?: number;

  private _input: HTMLInputElement | null = null;
  private _container: HTMLDivElement | null = null;
  private _cells: HTMLDivElement[] = [];
  private _observer: MutationObserver | null = null;
  private _root: Node | null = null;
  private _focusTimer = 0;
  /** Attributes written on the input by the element, to take back on teardown. */
  private _defaults = new Map<string, string>();
  /** `digits` as the setup read it, which happens before the first update. */
  private _appliedDigits = DEFAULT_DIGITS;
  /** The code last announced by `complete`, so one entry fires it once. */
  private _completed: string | null = null;
  private _restoreValueProperty: (() => void) | null = null;

  override connectedCallback() {
    super.connectedCallback();
    if (!this._setup()) this._awaitInput();
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this._teardown();
  }

  override updated(changed: Map<string, unknown>) {
    if (this._input && this.digits !== this._appliedDigits) {
      this._teardown();
      this._setup();
    } else if (changed.has('separatorAfter')) {
      this._renderCells();
    }
  }

  // --- Setup / Teardown ---

  /** The parser or a framework may add the input after the element. */
  private _awaitInput() {
    this._observer = new MutationObserver(() => {
      if (!this.querySelector('input')) return;
      this._teardown();
      this._setup();
    });
    this._observer.observe(this, { childList: true, subtree: true });
  }

  private _setup(): boolean {
    const input = this.querySelector<HTMLInputElement>('input');
    if (!input) return false;
    this._input = input;
    this._appliedDigits = this.digits;

    this._applyDefaults(input);

    // Decorative: the input beside it carries the name, the value and the focus.
    this._container = document.createElement('div');
    this._container.className = cls('otp-input-cells');
    this._container.setAttribute('aria-hidden', 'true');
    this._renderCells();
    // Last, after the consumer's nodes: the input never moves, so it keeps its
    // focus when the script loads while the user types.
    this.append(this._container);

    this._watchValueProperty(input);

    // Capture on the host: the value is clean before any listener on the input.
    this.addEventListener('input', this._onInput, true);
    // While bubbling: after the listeners on the input (`v-model`) have the value.
    this.addEventListener('input', this._announceComplete);
    input.addEventListener('compositionend', this._onCompositionEnd);
    input.addEventListener('keydown', this._onKeyDown);
    input.addEventListener('beforeinput', this._onBeforeInput);
    input.addEventListener('paste', this._onPaste);
    input.addEventListener('click', this._onClick);
    input.addEventListener('keyup', this._updateCells);
    input.addEventListener('selectionchange', this._updateCells);
    input.addEventListener('focus', this._onFocus);
    input.addEventListener('blur', this._updateCells);
    // `reset` is not composed: listen in the tree the form is in.
    this._root = this.getRootNode();
    this._root.addEventListener('reset', this._onReset);
    // The browser gives a field its value back (Back, reload) without an event.
    window.addEventListener('pageshow', this._updateCells);

    this._observer = new MutationObserver(this._onMutation);
    this._observer.observe(this, { childList: true });
    this._observer.observe(input, {
      attributes: true,
      attributeOldValue: true,
      attributeFilter: ['maxlength', 'type', 'inputmode', 'value'],
    });
    return true;
  }

  private _teardown() {
    this._observer?.disconnect();
    this._observer = null;
    clearTimeout(this._focusTimer);

    const input = this._input;
    if (!input) return;

    this.removeEventListener('input', this._onInput, true);
    this.removeEventListener('input', this._announceComplete);
    input.removeEventListener('compositionend', this._onCompositionEnd);
    input.removeEventListener('keydown', this._onKeyDown);
    input.removeEventListener('beforeinput', this._onBeforeInput);
    input.removeEventListener('paste', this._onPaste);
    input.removeEventListener('click', this._onClick);
    input.removeEventListener('keyup', this._updateCells);
    input.removeEventListener('selectionchange', this._updateCells);
    input.removeEventListener('focus', this._onFocus);
    input.removeEventListener('blur', this._updateCells);
    this._root?.removeEventListener('reset', this._onReset);
    window.removeEventListener('pageshow', this._updateCells);
    this._restoreValueProperty?.();

    for (const [name, value] of this._defaults) {
      if (input.getAttribute(name) === value) input.removeAttribute(name);
    }
    this._defaults.clear();
    this._container?.remove();

    this._container = null;
    this._cells = [];
    this._root = null;
    this._input = null;
  }

  /** Attributes the author left out. The ones they wrote always win. */
  private _applyDefaults(input: HTMLInputElement) {
    const setDefault = (name: string, value: string) => {
      if (input.hasAttribute(name)) return;
      input.setAttribute(name, value);
      this._defaults.set(name, value);
    };

    setDefault('type', 'text');
    setDefault('inputmode', 'numeric');
    setDefault('autocomplete', 'one-time-code');
    // `maxLength` is -1 when the attribute is missing or not a number.
    if (input.maxLength < 1) {
      setDefault('maxlength', String(this.digits >= 1 ? Math.floor(this.digits) : DEFAULT_DIGITS));
    }
    setDefault('pattern', `${this._isNumeric ? String.raw`\d` : '.'}{${this._length}}`);
  }

  private _onMutation = (records: MutationRecord[]) => {
    const input = this._input;
    const inputChanged = !input || !this.contains(input);
    const limitsChanged = records.some(
      (record) =>
        record.type === 'attributes' &&
        record.attributeName !== 'value' &&
        record.oldValue !== input?.getAttribute(record.attributeName!),
    );
    if (inputChanged || limitsChanged) {
      this._teardown();
      if (!this._setup()) this._awaitInput();
    } else {
      this._updateCells();
    }
  };

  /**
   * A script that writes `input.value` (to empty it after a wrong code, or a
   * framework binding) fires no event. Shadow the property on this input to see
   * it, over whatever is there: React puts its own on the inputs it renders.
   */
  private _watchValueProperty(input: HTMLInputElement) {
    const own = Object.getOwnPropertyDescriptor(input, 'value');
    const base = own ?? Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!;
    const updateCells = this._updateCells;
    const set = (value: string) => {
      base.set!.call(input, value);
      updateCells();
    };
    Object.defineProperty(input, 'value', {
      configurable: true,
      enumerable: base.enumerable,
      get: () => base.get!.call(input) as string,
      set,
    });
    this._restoreValueProperty = () => {
      this._restoreValueProperty = null;
      // Someone shadowed it after us: theirs calls ours, leave the chain alone.
      if (Object.getOwnPropertyDescriptor(input, 'value')?.set !== set) return;
      if (own) Object.defineProperty(input, 'value', own);
      else delete (input as Partial<HTMLInputElement>).value;
    };
  }

  // --- Cells ---

  private get _length(): number {
    const length = this._input?.maxLength ?? 0;
    return length > 0 ? length : DEFAULT_DIGITS;
  }

  private _renderCells() {
    if (!this._container) return;
    const length = this._length;
    this._cells = Array.from({ length }, () => {
      const cell = document.createElement('div');
      cell.className = cls('otp-input-cell');
      cell.append(document.createElement('span'));
      return cell;
    });
    this._container.replaceChildren(...this._cells);

    const after = this.separatorAfter ?? 0;
    if (after > 0 && after < length) {
      const separator = document.createElement('span');
      separator.className = cls('otp-input-separator');
      this._cells[Math.ceil(after) - 1].after(separator);
    }
    this._updateCells();
  }

  private _updateCells = (): void => {
    const input = this._input;
    if (!input) return;
    const { value } = input;
    if (value.length < this._length) this._completed = null;
    const start = input.selectionStart ?? value.length;
    const end = input.selectionEnd ?? start;
    // With nothing selected, the cell the next character goes to; the last one
    // once the code is complete.
    const first = Math.min(start, this._cells.length - 1);
    const last = Math.max(end - 1, first);
    // Not `document.activeElement`: in a shadow root, that is the root's host.
    const focused = input.matches(':focus');

    this._cells.forEach((cell, i) => {
      const char = value[i] ?? '';
      cell.firstElementChild!.textContent = char && input.type === 'password' ? '•' : char;
      cell.toggleAttribute('data-filled', char !== '');
      cell.toggleAttribute('data-active', focused && i >= first && i <= last);
    });
  };

  /** Deferred: on a click, the selection is only set after `focus`. */
  private _onFocus = (): void => {
    clearTimeout(this._focusTimer);
    this._focusTimer = window.setTimeout(this._updateCells, 0);
  };

  private _onReset = (event: Event): void => {
    // The fields are emptied after the event.
    if (event.target === this._input?.form) setTimeout(this._updateCells, 0);
  };

  /**
   * The input's own text is small and sits at the start of the row, so the
   * browser puts the cursor away from the clicked cell. Select the digit of that
   * cell, which the next key then replaces.
   */
  private _onClick = (event: MouseEvent): void => {
    const input = this._input;
    // `detail` is 0 for a click from a label or a script; from 2 on, the user
    // is selecting the whole code.
    if (!input || !this._hasSelection || event.detail !== 1) return;
    const index = this._cells.findIndex(
      (cell) => event.clientX <= cell.getBoundingClientRect().right,
    );
    const { length } = input.value;
    if (index >= 0 && index < length) input.setSelectionRange(index, index + 1);
    else input.setSelectionRange(length, length);
    this._updateCells();
  };

  // --- Typing and pasting ---

  private get _isNumeric(): boolean {
    return this._input?.inputMode === 'numeric';
  }

  /** `type="number"` and `type="email"` have no selection API: its calls throw. */
  private get _hasSelection(): boolean {
    return this._input?.selectionStart != null;
  }

  /** Drops what is never part of the code: the characters used to group it. */
  private _clean(text: string): string {
    return text.replace(this._isNumeric ? /\D/g : /[\s\p{Dash_Punctuation}]/gu, '');
  }

  /** The code in a pasted text: in "Your code for 24/7 is 123456", the 6 digits in a row. */
  private _extract(text: string): string {
    const code = this._isNumeric && text.match(new RegExp(`(?<!\\d)\\d{${this._length}}(?!\\d)`));
    return code ? code[0] : this._clean(text);
  }

  private _onPaste = (event: ClipboardEvent): void => {
    this._take(event, event.clipboardData?.getData('text') ?? '');
  };

  /**
   * Safari empties the `data` of `beforeinput` once `maxlength` is reached, so
   * `_take()` can't replace a digit there: select it before the key goes in.
   * Android names no key, and goes through `_take()`.
   */
  private _onKeyDown = (event: KeyboardEvent): void => {
    const input = this._input;
    const { key } = event;
    if (!input || !this._hasSelection || input.readOnly || event.isComposing) return;
    if (event.ctrlKey || event.metaKey || key.length !== 1 || !this._clean(key)) return;
    const { selectionStart: start, selectionEnd: end, value } = input;
    if (start === null || start !== end || start >= value.length) return;
    if (value.length >= this._length) input.setSelectionRange(start, start + 1);
  };

  private _onBeforeInput = (event: InputEvent): void => {
    // Text still being composed (an input method) is cleaned once it is in.
    if (!event.data || !event.cancelable || event.isComposing) return;
    this._take(event, event.data);
  };

  /** Lets the browser insert `raw`, or inserts the right text in its place. */
  private _take(event: Event, raw: string) {
    const input = this._input;
    if (!input || !this._hasSelection || input.readOnly || !raw) return;
    const text = this._extract(raw);
    const { value } = input;
    const start = input.selectionStart ?? value.length;
    const end = input.selectionEnd ?? start;
    const length = this._length;

    let selection: [number, number] = [start, end];
    // A whole code replaces what is there, wherever the cursor is.
    if (text.length >= length) selection = [0, value.length];
    // `maxlength` refuses any key in a complete code: replace the next digit.
    else if (start === end && value.length >= length) selection = [start, start + text.length];

    const sameSelection = selection[0] === start && selection[1] === end;
    if (text === raw && sameSelection) return;

    event.preventDefault();
    if (!text || selection[0] >= length) return;
    input.setSelectionRange(...selection);
    const kept = value.length - (Math.min(selection[1], value.length) - selection[0]);
    this._insert(input, text.slice(0, length - kept));
  }

  private _insert(input: HTMLInputElement, text: string) {
    // Deprecated, but the only insertion that keeps undo and the native `input`
    // and `change` events. It acts on the focused field, hence the check.
    if (input.matches(':focus') && document.execCommand('insertText', false, text)) return;
    input.setRangeText(text, input.selectionStart ?? 0, input.selectionEnd ?? 0, 'end');
    input.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
  }

  /** Chromium fires no `input` after the composition: clean what it left. */
  private _onCompositionEnd = (): void => {
    const input = this._input;
    if (!input || !this._hasSelection) return;
    const { value } = input;
    const text = this._clean(value);
    if (text === value) return;
    input.setRangeText(text, 0, value.length, 'end');
    input.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
  };

  private _announceComplete = (event: Event): void => {
    const input = this._input;
    if (!input || event.target !== input) return;
    const { value } = input;
    if (value.length < this._length || value === this._completed) return;
    // Still being composed, with characters that will be dropped.
    if (this._clean(value) !== value) return;
    this._completed = value;
    this.dispatchEvent(new OtpCompleteEvent(value));
  };

  private _onInput = (event: Event): void => {
    const input = this._input;
    if (!input || event.target !== input) return;
    // What went past `beforeinput`: an input method, a password manager.
    if (this._hasSelection && !(event as InputEvent).isComposing) {
      const { value } = input;
      const text = this._clean(value);
      // Not `value =`: React would take it for its own write and skip `onChange`.
      if (text !== value) input.setRangeText(text, 0, value.length, 'end');
    }
    this._updateCells();
  };
}
