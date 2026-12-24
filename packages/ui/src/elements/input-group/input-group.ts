import { property } from 'lit/decorators.js';
import { LuxenElement } from '../../shared/luxen-element.js';
import { LocalizeController } from '../../shared/localize.js';
import { cls } from '../../registry.js';

/**
 * The platform's own `value` accessor, below any instance-level wrapper. Read
 * on first use, not at module scope: there is no `HTMLInputElement` on the
 * server, and importing this module there must not throw.
 */
let nativeValueAccessor: PropertyDescriptor | undefined;
const nativeValue = () =>
  (nativeValueAccessor ??= Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!);

/** Attributes that keep the browser from correcting a password shown as text. */
const REVEALED_ATTRIBUTES = { spellcheck: 'false', autocapitalize: 'none', autocorrect: 'off' };

/** What a click in the group must leave alone: it has its own use for the click. */
const INTERACTIVE =
  'button, a, input, select, textarea, summary, label, [tabindex], [contenteditable], [popover], dialog';

export type InputGroupSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

/**
 * @summary Adds context or actions to a text field, such as a unit or a show-password button.
 *
 * Groups a text input with leading or trailing adornments — icons, units, buttons — inside one bordered field.
 *
 * Layout is pure CSS: children render in DOM order, so an `<l-icon>` placed
 * before the `<input>` is a leading adornment and a `<span>` after it is a
 * trailing one. JavaScript only layers behavior on top: a `type="search"`
 * input gets a clear button and `password-toggle` a show/hide button, both
 * injected at upgrade time (without JS the field stays a plain input — no dead
 * button), and clicking the group's empty area, an icon or a unit focuses the
 * input. The input is a direct child of the group.
 *
 * @example
 * ```html
 * <l-input-group password-toggle>
 *   <input type="password" autocomplete="current-password" />
 * </l-input-group>
 * ```
 *
 * @cssClass .l-input-group-toggle - The injected show/hide password button.
 * @cssClass .l-input-group-clear - The injected clear button, `inert` and invisible (its square kept) while the input is empty, disabled or read-only.
 *
 * @cssproperty [--height=var(--l-form-control-height)] - Control height.
 * @cssproperty [--border-radius=var(--l-form-control-border-radius)] - Corner radius.
 * @cssproperty [--clear-icon=var(--l-icon-clear)] - Glyph of the clear button (and of the native search clear), as a `url()`.
 * @cssproperty --show-icon - Glyph of the password toggle while the password is masked, as a `url()`. Masked, so color is taken from the button, not the image.
 * @cssproperty --hide-icon - Glyph of the password toggle while the password is shown, as a `url()`.
 *
 * @customElement l-input-group
 */
export class InputGroup extends LuxenElement {
  private _localize = new LocalizeController(this);

  override createRenderRoot() {
    return this;
  }

  /**
   * Add a button that shows or hides the password after the inner
   * `input[type="password"]`. The password is masked again when its form is submitted.
   */
  @property({ type: Boolean, reflect: true, attribute: 'password-toggle' })
  passwordToggle = false;

  /**
   * Leave out the clear button a `type="search"` input otherwise gets (shown
   * while it has a value; Escape clears it too).
   */
  @property({ type: Boolean, reflect: true, attribute: 'without-clear' })
  withoutClear = false;

  /** Control size — maps the height to the shared `--l-size-control-*` scale (default `md`). */
  @property({ reflect: true })
  size?: InputGroupSize;

  private _input: HTMLInputElement | null = null;
  private _toggleBtn: HTMLButtonElement | null = null;
  /** The form to watch while the password is shown. */
  private _revealedForm: HTMLFormElement | null = null;
  /** The input's own values of `REVEALED_ATTRIBUTES`, or null while it is masked. */
  private _maskedAttributes: Map<string, string | null> | null = null;
  private _clearBtn: HTMLButtonElement | null = null;
  /** The `value` accessor installed on the input to see changes made by code. */
  private _valueWatch: PropertyDescriptor | null = null;
  /** The input's own `value` accessor before ours (a framework's), restored on teardown. */
  private _valueBefore: PropertyDescriptor | undefined;
  private _form: HTMLFormElement | null = null;
  /** The field was just cleared: its `change` is out, the browser's would repeat it. */
  private _clearCommitted = false;
  private _observer: MutationObserver | null = null;
  /** Watches the group's children, so an input a framework swaps in gets set up. */
  private _childObserver: MutationObserver | null = null;

  override connectedCallback() {
    super.connectedCallback();
    this.addEventListener('mousedown', this._onMouseDown);
    this.addEventListener('click', this._onGroupClick);
    // Sees the input arrive when the element upgrades mid-parse, a framework
    // replacing it rather than updating it (`v-if` / `v-else`, a changed
    // `:key`), and one removing our buttons. Our own insertions fire this too;
    // they change nothing, so they cost one query.
    this._childObserver ??= new MutationObserver(this._onChildrenChange);
    this._childObserver.observe(this, { childList: true });
    this._setup();
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this.removeEventListener('mousedown', this._onMouseDown);
    this.removeEventListener('click', this._onGroupClick);
    this._childObserver?.disconnect();
    this._teardownInput();
  }

  /** Drop every hook on the current input: its observer, buttons and listeners. */
  private _teardownInput() {
    this._observer?.disconnect();
    this._teardownToggle();
    this._teardownClear();
    this._input = null;
  }

  /** The group's own input: one nested in an adornment (a popover) is not it. */
  private _findInput() {
    return this.querySelector<HTMLInputElement>(":scope > input:not([type='hidden'])");
  }

  private _onChildrenChange = () => {
    if (this._findInput() !== this._input) {
      this._teardownInput();
      this._setup();
      return;
    }
    // Hydration drops the nodes missing from the server markup (Vue does), our
    // button included when the element upgraded first: put it back.
    for (const btn of [this._clearBtn, this._toggleBtn]) {
      if (btn && btn.parentNode !== this) this._input?.after(btn);
    }
  };

  private _setup() {
    this._input = this._findInput();
    if (!this._input) return;
    // One observer for both injected buttons: the toggle mirrors `disabled`,
    // the clear button hides on `disabled` / `readonly`, and a `value` or
    // `type` attribute change can show, hide or drop it.
    this._observer ??= new MutationObserver(() => {
      this._syncToggle();
      this._syncClear();
    });
    this._observer.observe(this._input, {
      attributes: true,
      attributeFilter: ['disabled', 'readonly', 'value', 'type'],
    });
    this._syncToggle();
    this._syncClear();
  }

  override updated(changed: Map<string, unknown>) {
    if (changed.has('passwordToggle')) this._syncToggle();
    if (changed.has('withoutClear')) this._syncClear();
    // The labels are set imperatively (outside any render), so re-apply them on
    // every update to track a language change (the localize controller calls
    // requestUpdate when <html lang> changes).
    this._toggleBtn?.setAttribute('aria-label', this._localize.term('showPassword'));
    this._clearBtn?.setAttribute('aria-label', this._localize.term('clear'));
  }

  // --- Password toggle ---

  /**
   * Create or remove the toggle button to match `password-toggle` and the input
   * type, then have it follow the input: the type can also change by script.
   */
  private _syncToggle() {
    const input = this._input;
    if (!this.passwordToggle || !input?.matches('[type="password"], [type="text"]')) {
      this._teardownToggle();
      return;
    }
    if (!this._toggleBtn) {
      this._toggleBtn = this._createToggleButton();
      input.after(this._toggleBtn);
    }
    const revealed = input.type === 'text';
    this._toggleBtn.disabled = input.disabled;
    this._toggleBtn.setAttribute('aria-pressed', String(revealed));
    if (revealed) this._guardRevealed(input);
    else this._releaseRevealed();
  }

  private _createToggleButton(): HTMLButtonElement {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = cls('input-group-toggle');
    // APG toggle-button pattern: a fixed label, state conveyed by aria-pressed.
    btn.setAttribute('aria-label', this._localize.term('showPassword'));
    btn.addEventListener('click', this._onToggle);
    return btn;
  }

  private _teardownToggle() {
    if (!this._toggleBtn) return;
    this._toggleBtn.removeEventListener('click', this._onToggle);
    this._toggleBtn.remove();
    this._toggleBtn = null;
    // Never leave a revealed password behind the toggle's removal.
    if (this._input?.type === 'text') this._input.type = 'password';
    this._releaseRevealed();
  }

  /** While the password is plain text: no correction, and masked again on submit. */
  private _guardRevealed(input: HTMLInputElement) {
    if (this._maskedAttributes) return;
    this._maskedAttributes = new Map();
    for (const [name, value] of Object.entries(REVEALED_ATTRIBUTES)) {
      this._maskedAttributes.set(name, input.getAttribute(name));
      input.setAttribute(name, value);
    }
    this._revealedForm = input.form;
    // Capture: before the page's own submit listeners, which may navigate.
    this._revealedForm?.addEventListener('submit', this._mask, { capture: true });
  }

  private _releaseRevealed() {
    this._maskedAttributes?.forEach((value, name) => {
      if (value === null) this._input?.removeAttribute(name);
      else this._input?.setAttribute(name, value);
    });
    this._maskedAttributes = null;
    this._revealedForm?.removeEventListener('submit', this._mask, { capture: true });
    this._revealedForm = null;
  }

  /** Browsers save a submitted text field for autocompletion, never a password. */
  private _mask = () => {
    if (this._input) this._input.type = 'password';
    this._syncToggle();
  };

  private _onToggle = () => {
    if (!this._input) return;
    this._input.type = this._input.type === 'password' ? 'text' : 'password';
    this._syncToggle();
  };

  // --- Clear button ---

  /** Create, remove, show or hide the clear button to match the input type, `without-clear` and the value. */
  private _syncClear() {
    const input = this._input;
    const wantsClear = !this.withoutClear && input?.matches('input[type="search"]');

    if (wantsClear && input && !this._clearBtn) {
      this._clearBtn = this._createClearButton();
      input.after(this._clearBtn);
      input.addEventListener('input', this._onInputValue);
      input.addEventListener('blur', this._onBlur);
      this.addEventListener('change', this._onChange, { capture: true });
      // On the group, not the input: every listener on the input itself runs
      // first, whenever it was added, so its `preventDefault()` is seen.
      this.addEventListener('keydown', this._onKeyDown);
      this._form = input.form;
      this._form?.addEventListener('reset', this._onFormReset);
      this._watchValue(input);
    } else if (!wantsClear) {
      this._teardownClear();
      return;
    }

    if (this._clearBtn && input) {
      // `inert`, not `hidden`: it takes the button out of the Tab order, the
      // accessibility tree and hit-testing, while the stylesheet keeps its
      // square (so the field never changes width). A host's `[hidden]` rule,
      // such as Tailwind's preflight (`display: none !important`), would
      // collapse it.
      this._clearBtn.inert = !this._canClear(input);
    }
  }

  /** A value the user is allowed to remove. A disabled fieldset changes nothing
      on the input, so only the stylesheet can follow it. */
  private _canClear(input: HTMLInputElement): boolean {
    return input.value !== '' && !input.readOnly && !input.disabled;
  }

  private _createClearButton(): HTMLButtonElement {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = cls('input-group-clear');
    btn.setAttribute('aria-label', this._localize.term('clear'));
    btn.addEventListener('click', this._onClearClick);
    return btn;
  }

  private _teardownClear() {
    if (!this._clearBtn) return;
    this._clearBtn.removeEventListener('click', this._onClearClick);
    this._clearBtn.remove();
    this._clearBtn = null;
    this.removeEventListener('keydown', this._onKeyDown);
    this.removeEventListener('change', this._onChange, { capture: true });
    this._clearCommitted = false;
    if (this._input) {
      this._input.removeEventListener('input', this._onInputValue);
      this._input.removeEventListener('blur', this._onBlur);
      this._unwatchValue(this._input);
    }
    this._form?.removeEventListener('reset', this._onFormReset);
    this._form = null;
  }

  /**
   * See `value` set by code (a framework resetting its model) as well as by
   * the user: no event fires for it, so wrap the accessor on this one input.
   * An accessor already on the instance (React's value tracker) is wrapped,
   * not replaced, and restored on teardown.
   */
  private _watchValue(input: HTMLInputElement) {
    this._valueBefore = Object.getOwnPropertyDescriptor(input, 'value');
    const inner = this._valueBefore?.set ? this._valueBefore : nativeValue();
    const onSet = () => this._syncClear();
    this._valueWatch = {
      configurable: true,
      enumerable: inner.enumerable,
      get(this: HTMLInputElement) {
        return inner.get!.call(this);
      },
      set(this: HTMLInputElement, value: string) {
        inner.set!.call(this, value);
        onSet();
      },
    };
    Object.defineProperty(input, 'value', this._valueWatch);
  }

  private _unwatchValue(input: HTMLInputElement) {
    // Leave the accessor alone if someone wrapped it after us.
    if (Object.getOwnPropertyDescriptor(input, 'value')?.set === this._valueWatch?.set) {
      if (this._valueBefore) Object.defineProperty(input, 'value', this._valueBefore);
      else delete (input as { value?: string }).value;
    }
    this._valueWatch = null;
    this._valueBefore = undefined;
  }

  /**
   * Empty the input as a committed user edit: focus first (the button hides
   * once the value is gone, and focus must not fall to the page), then a
   * bubbling `input` so `v-model` and React state follow, then `change`, as
   * `l-combobox`'s clear does: a value set by script is not a user edit, so the
   * browser would never fire `change` for it on blur, and `v-model.lazy` or a
   * `change` listener would keep the old text. The value goes through the
   * platform setter, below any instance wrapper: React's tracker would
   * otherwise record '' and drop the `input` as "no change".
   */
  private _clear() {
    const input = this._input;
    if (!input) return;
    input.focus();
    nativeValue().set!.call(input, '');
    input.dispatchEvent(
      new InputEvent('input', { bubbles: true, composed: true, inputType: 'deleteContent' }),
    );
    this._clearCommitted = true;
    input.dispatchEvent(new Event('change', { bubbles: true }));
    this._syncClear();
  }

  private _onClearClick = () => this._clear();

  private _onInputValue = () => {
    this._clearCommitted = false;
    this._syncClear();
  };

  /**
   * After typing then clearing, the browser still fires its own `change` for
   * the typing, on blur or Enter: the clearing already fired it.
   */
  private _onChange = (event: Event) => {
    if (!event.isTrusted || !this._clearCommitted || event.target !== this._input) return;
    this._clearCommitted = false;
    if (this._input?.value === '') event.stopImmediatePropagation();
  };

  private _onBlur = () => {
    this._clearCommitted = false;
  };

  /** The form's reset restores the default value after the `reset` event. */
  private _onFormReset = () => {
    setTimeout(() => this._syncClear(), 0);
  };

  /**
   * Escape clears a field that has a value, and goes no further: an enclosing
   * `l-dialog` or `l-drawer` stays open. On an empty field it is left alone, so
   * the next Escape closes the dialog. An Escape another listener already
   * handled (a suggestion list closing, `preventDefault()`) is left alone too:
   * one key press, one action.
   */
  private _onKeyDown = (event: KeyboardEvent) => {
    const input = this._input;
    if (event.key !== 'Escape' || event.target !== input || !input) return;
    if (event.isComposing || event.defaultPrevented || !this._canClear(input)) return;
    event.preventDefault();
    event.stopPropagation();
    this._clear();
  };

  // --- Click-to-focus ---

  /** The composed path sees into an adornment's shadow root (an `l-select`). */
  private _hitsControl(event: MouseEvent, except: (Element | null)[] = []) {
    const path = event.composedPath();
    return path
      .slice(0, path.indexOf(this))
      .some(
        (node) => node instanceof Element && !except.includes(node) && node.matches(INTERACTIVE),
      );
  }

  /**
   * Pressing an injected button, an icon or the padding keeps the focus of a
   * field being typed in. Losing it would fire `change` and validate a value
   * the user has not finished.
   */
  private _onMouseDown = (event: MouseEvent) => {
    if (!this._input?.matches(':focus')) return;
    if (!this._hitsControl(event, [this._toggleBtn, this._clearBtn])) event.preventDefault();
  };

  /** The group draws the field: a click on its padding, an icon or a unit
      focuses the input, like clicking a native input's own padding. */
  private _onGroupClick = (event: MouseEvent) => {
    if (!this._hitsControl(event)) this._input?.focus();
  };
}
