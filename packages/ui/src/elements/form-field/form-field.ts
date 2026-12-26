import type { PropertyValues } from 'lit';
import { property } from 'lit/decorators.js';
import { LuxenElement } from '../../shared/luxen-element.js';
import { cls, uniqueId } from '../../registry.js';
import { afterPressOutside, watchPresses } from '../../shared/pointer-press.js';
import { firstInvalid, isSubmitting, watchSubmitAttempts } from '../../shared/submit-attempt.js';

type NativeControl = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;
/** A form-associated custom element (e.g. `l-slider`) exposes the same constraint
 * surface as a native control but doesn't match the native selector. */
type FormControl =
  | NativeControl
  | (HTMLElement & {
      checkValidity(): boolean;
      readonly validity?: ValidityState;
      readonly willValidate?: boolean;
    });

/** Native controls that take a value: a hidden input or a button is not one. */
const CONTROL_SELECTOR = `input:not(${['hidden', 'submit', 'button', 'reset', 'image']
  .map((type) => `[type="${type}"]`)
  .join()}), select, textarea`;

/** What a page changes on a field after it has rendered. */
const OBSERVED_ATTRIBUTES = [
  'aria-describedby',
  'aria-invalid',
  'class',
  'disabled',
  'for',
  'id',
  'readonly',
  'required',
  'type',
];

const isRadio = (el: unknown): el is HTMLInputElement =>
  el instanceof HTMLInputElement && el.type === 'radio';

/** Two radios of which only one can be picked. */
const isSameGroup = (a: unknown, b: unknown) =>
  isRadio(a) && isRadio(b) && !!a.name && a.name === b.name && a.form === b.form;

const formOf = (el: HTMLElement) => (el as { form?: HTMLFormElement | null }).form ?? null;

/** The browser does not validate a disabled or read-only control (`willValidate`). */
const failsConstraints = (control: FormControl) =>
  control.willValidate !== false && control.validity?.valid === false;

export type FormFieldLayout = 'inline' | 'stacked';

/**
 * @summary Labels a form control and tells the user what it expects and what is wrong.
 *
 * Progressively enhances a label + control + messages group: wires the
 * accessibility plumbing (`id`/`for`, `aria-describedby`, `aria-invalid`,
 * required indicator) and picks an inline or stacked layout from the control type.
 *
 * Styling stays on the control (`.l-checkbox`, …); inside a field a bare control
 * is auto-styled by the element CSS. Add `unstyled` to keep the ARIA wiring while
 * opting out of that auto-styling (e.g. for a third-party control).
 *
 * @example
 * ```html
 * <l-form-field>
 *   <label>Subscribe to the newsletter</label>
 *   <input type="checkbox" />
 *   <p class="l-hint">One email a month, unsubscribe anytime.</p>
 *   <p class="l-error">Please make a choice to continue.</p>
 * </l-form-field>
 * ```
 *
 * @slot - A `<label>`, one form control (a native `input` / `select` /
 * `textarea`, or a form-associated custom element such as `l-slider`), and
 * optional `.l-hint` / `.l-error` message elements, in any order. A `<fieldset>`
 * of radios with its `<legend>` stands for the label and the control.
 *
 * @cssClass .l-hint - Helper text element. Always visible; linked via `aria-describedby`.
 * @cssClass .l-error - Error message element. Hidden until invalid, then revealed and linked via `aria-describedby`. Announced with `role="alert"`, or by the focus on a refused submit.
 *
 * @customElement l-form-field
 */
export class FormField extends LuxenElement {
  override createRenderRoot() {
    return this;
  }

  /** Layout, derived from the control type (`inline` for checkbox/radio/switch, otherwise `stacked`). Set one to force it. */
  @property({ reflect: true })
  layout?: FormFieldLayout;

  /** Reflected when the control is required. Drives the label marker. */
  @property({ type: Boolean, reflect: true })
  required = false;

  /** Reflected when the control is not required. */
  @property({ type: Boolean, reflect: true })
  optional = false;

  /**
   * Set while the control has an error to show: once the user has left it, changed it or tried to
   * submit. Set it yourself for an error the browser can't find, such as a server check: it shows
   * until the user edits the value.
   */
  @property({ type: Boolean, reflect: true })
  invalid = false;

  /** Opt out of auto-styling the control; the ARIA wiring is preserved. */
  @property({ type: Boolean, reflect: true })
  unstyled = false;

  /** What `aria-invalid` and `aria-describedby` go on: the control, or the `<fieldset>` of a radio group. */
  private _control: FormControl | HTMLFieldSetElement | null = null;
  private _hint: HTMLElement | null = null;
  private _error: HTMLElement | null = null;
  /** The user has left or changed the control, or tried to submit: its errors may show. */
  private _hasInteracted = false;
  /** The page says the value is wrong (a server check): kept until the user edits it. */
  private _pageInvalid = false;
  // The last state written here: anything else found there comes from the page.
  private _shownInvalid = false;
  private _writtenAriaInvalid: string | null = null;
  /** Message ids put in `aria-describedby`; the other ids there belong to the page. */
  private _linkedIds = new Set<string>();
  /** The error that got its `role="alert"` here: one the page wrote is left alone. */
  private _alert: HTMLElement | null = null;
  /** The focus reads the errors that show: they are not announced as alerts too. */
  private _isQuiet = false;
  /** The `aria-required` of the radio group was put here, not by the page. */
  private _wroteAriaRequired = false;
  private _autoLayout?: FormFieldLayout;
  private _autoFor = '';
  private _root: Node | null = null;
  private _awaited = new Set<string>();
  private _observer = new MutationObserver(() => this._sync());

  override connectedCallback() {
    super.connectedCallback();
    // Synchronous when the children are already there. Children that arrive,
    // change or go later (a parser still at work, a framework) are observed.
    this._observer.observe(this, {
      subtree: true,
      childList: true,
      attributeFilter: OBSERVED_ATTRIBUTES,
    });
    // A `<fieldset disabled>` around the field ends the validation of its control.
    for (
      let el = this.closest('fieldset');
      el;
      el = el.parentElement?.closest('fieldset') ?? null
    ) {
      this._observer.observe(el, { attributeFilter: ['disabled'] });
    }
    this._root = this.getRootNode();
    this._root.addEventListener('reset', this._onReset);
    this._root.addEventListener('change', this._onRootChange);
    if (this._control) this._listen(this._control);
    this._sync();
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this._observer.disconnect();
    this._root?.removeEventListener('reset', this._onReset);
    this._root?.removeEventListener('change', this._onRootChange);
    if (this._control) this._unlisten(this._control);
  }

  protected override willUpdate(changed: PropertyValues<this>) {
    if (changed.has('invalid') && this.invalid !== this._shownInvalid) this._refresh();
  }

  /** Wires the label, the control and the messages as they are now. Safe to run again. */
  private _sync() {
    if (!this.isConnected) return;
    const control = this._findControl();
    if (control !== this._control) this._adopt(control);
    if (!control) return this._awaitDefinitions();

    // Consumer-authored markup, so these carry the consumer's configured
    // `cssPrefix` — match on `cls()`, not a hardcoded `.l-hint` / `.l-error`.
    this._hint = this.querySelector(`.${cls('hint')}`);
    this._error = this.querySelector(`.${cls('error')}`);
    if (this._hint && !this._hint.id) this._hint.id = uniqueId('hint');
    if (this._error && !this._error.id) this._error.id = uniqueId('error');

    const isGroup = control instanceof HTMLFieldSetElement;
    if (isGroup) {
      // A plain group cannot be exposed as invalid; a radio group can. Its
      // `<legend>` names it, and each `<label>` belongs to its own radio.
      if (!control.hasAttribute('role')) control.setAttribute('role', 'radiogroup');
    } else {
      this._linkLabel(control);
    }

    if (!this.layout || this.layout === this._autoLayout) {
      const isToggle =
        control instanceof HTMLInputElement && ['checkbox', 'radio'].includes(control.type);
      this.layout = this._autoLayout = isToggle ? 'inline' : 'stacked';
    }

    // Required indicator (control is the source of truth).
    this.required = isGroup
      ? !!control.querySelector('input[type="radio"]:required')
      : control.hasAttribute('required');
    this.optional = !this.required;
    if (isGroup) this._syncAriaRequired(control);

    this._refresh();
  }

  /** The `required` of a radio does not reach its group, which is exposed as not required. */
  private _syncAriaRequired(group: HTMLFieldSetElement) {
    if (this.required && group.getAttribute('role') === 'radiogroup') {
      if (group.hasAttribute('aria-required')) return;
      group.setAttribute('aria-required', 'true');
      this._wroteAriaRequired = true;
    } else if (this._wroteAriaRequired) {
      group.removeAttribute('aria-required');
      this._wroteAriaRequired = false;
    }
  }

  private _linkLabel(control: HTMLElement) {
    const label =
      this.querySelector<HTMLLabelElement>(':scope > label') ?? this.querySelector('label');
    if (!control.id) control.id = uniqueId('field');
    if (!label || label.contains(control)) return;
    if (!label.htmlFor || label.htmlFor === this._autoFor) {
      this._autoFor = control.id;
      if (label.htmlFor !== control.id) label.htmlFor = control.id;
    }
  }

  /**
   * The field's control: the first native `input` / `select` / `textarea` that
   * takes a value, or form-associated custom element (e.g. `l-slider`), which
   * exposes the same validity surface. A `<fieldset>` of radios inside the field
   * counts as one control.
   */
  private _findControl(): FormControl | HTMLFieldSetElement | null {
    for (const el of this.querySelectorAll<HTMLElement>('*')) {
      if (el.matches(CONTROL_SELECTOR)) {
        const group = isRadio(el) ? el.closest('fieldset') : null;
        return group && this.contains(group) ? group : (el as FormControl);
      }
      if ((el.constructor as { formAssociated?: boolean }).formAssociated) {
        return el as FormControl;
      }
    }
    return null;
  }

  /** A custom control may be defined after the field, as its module can load lazily. */
  private _awaitDefinitions() {
    for (const { localName: tag } of this.querySelectorAll('*')) {
      if (!tag.includes('-') || customElements.get(tag) || this._awaited.has(tag)) continue;
      this._awaited.add(tag);
      void customElements.whenDefined(tag).then(() => this._sync());
    }
  }

  private _adopt(control: FormControl | HTMLFieldSetElement | null) {
    if (this._control) this._unlisten(this._control);
    this._control = control;
    this._hasInteracted = false;
    this._writtenAriaInvalid = null;
    this._wroteAriaRequired = false;
    if (control) this._listen(control);
  }

  // Capture: `invalid` does not bubble, and a radio group listens for its radios.
  private _listen(control: HTMLElement) {
    watchSubmitAttempts();
    watchPresses();
    control.addEventListener('invalid', this._onInvalid, true);
    control.addEventListener('focusout', this._onFocusOut);
    control.addEventListener('change', this._onChange);
    control.addEventListener('input', this._onInput);
  }

  private _unlisten(control: HTMLElement) {
    control.removeEventListener('invalid', this._onInvalid, true);
    control.removeEventListener('focusout', this._onFocusOut);
    control.removeEventListener('change', this._onChange);
    control.removeEventListener('input', this._onInput);
  }

  private get _radios(): HTMLInputElement[] {
    return [...(this._control?.querySelectorAll<HTMLInputElement>('input[type="radio"]') ?? [])];
  }

  private _onInvalid = (event: Event) => {
    const control = this._control;
    const target = event.target as FormControl;
    const isGroup = control instanceof HTMLFieldSetElement;
    if (!control || (isGroup ? !isRadio(target) : target !== control)) return;

    // Suppress the browser's own bubble in favour of `l-error`. With no message
    // to show, the bubble is all the user gets: leave it.
    if (this._error?.textContent?.trim()) {
      const handled = event.defaultPrevented;
      event.preventDefault();
      // The browser focuses the first refused control, but never a canceled one.
      const form = formOf(target);
      if (!handled && form && isSubmitting(form)) {
        // Every error shows at once, and the focus reads the first one: as alerts
        // too, they would all be read in a row. A control that already has the
        // focus gets no focus event, so its error has to be an alert.
        if (!this.invalid) this._isQuiet = !this._hasFocus;
        if (firstInvalid(form) === target) target.focus();
      }
    }

    this._hasInteracted = true;
    // Never `checkValidity()` here: it fires another `invalid`, landing back
    // in this listener. A control with no `validity` is taken at the event's word.
    this._refresh(isGroup || target.validity ? undefined : true);
  };

  private get _hasFocus(): boolean {
    const root = this.getRootNode() as Document | ShadowRoot;
    return !!this._control?.contains(root.activeElement);
  }

  private _onFocusOut = (event: FocusEvent) => {
    // Still inside the control: a group's other radio, an editor's toolbar.
    const next = event.relatedTarget as Element | null;
    if (next && (this._control?.contains(next) || isSameGroup(this._control, next))) return;
    // A press on the field's own label takes the focus, then gives it back.
    this._afterPress((isLate) => !(isLate && this._hasFocus) && this._checkInteracted());
  };

  private _onChange = () => {
    this._pageInvalid = false;
    this._afterPress(() => this._checkInteracted());
  };

  private _checkInteracted() {
    this._hasInteracted = true;
    this._refresh(this._checkBareControl());
  }

  /**
   * An error takes room as it shows: when a press elsewhere on the page takes the
   * focus out of the control, wait for its end, or the button being pressed moves
   * away and misses its click.
   */
  private _afterPress(callback: (isLate: boolean) => void) {
    const control = this._control;
    if (!control) return;
    afterPressOutside(control, (isLate) => {
      // The click may have closed the form, or replaced the control.
      if (!isLate || (this.isConnected && control === this._control)) callback(isLate);
    });
  }

  /** Typing corrects an error that shows, and never brings the first one. */
  private _onInput = () => {
    this._pageInvalid = false;
    this._refresh(this._hasInteracted ? this._checkBareControl() : undefined);
  };

  /** Picking a radio settles the others of its group, which fire nothing. */
  private _onRootChange = (event: Event) => {
    if (event.target === this._control || !isSameGroup(this._control, event.target)) return;
    this._pageInvalid = false;
    this._refresh();
  };

  private _onReset = (event: Event) => {
    // The values go back once the event is over, unless a listener cancels it.
    setTimeout(() => {
      const control = this._control;
      if (event.defaultPrevented || !control || formOf(control) !== event.target) return;
      this._hasInteracted = false;
      this._pageInvalid = false;
      this._refresh();
    });
  };

  /**
   * Ask a control that has no `validity`: `checkValidity()` is its only answer,
   * and fires `invalid`, so only when the user does something.
   */
  private _checkBareControl(): boolean | undefined {
    const control = this._control;
    if (!control || control instanceof HTMLFieldSetElement || control.validity) return undefined;
    return !control.checkValidity();
  }

  /** `validity` reads the state without firing `invalid` at the control. */
  private _failsConstraints(): boolean {
    const control = this._control;
    if (!control) return false;
    if (control instanceof HTMLFieldSetElement) return this._radios.some(failsConstraints);
    return control.validity ? failsConstraints(control) : this._shownInvalid;
  }

  /** Shows or hides the error. `fails` is given when the control has no `validity` to read. */
  private _refresh(fails?: boolean) {
    const control = this._control;
    if (!control) return;

    // Read what the page has set since: `invalid` on the field, or
    // `aria-invalid` on the control.
    const setOnField = this.invalid !== this._shownInvalid;
    if (setOnField) {
      this._pageInvalid = this.invalid;
      if (!this.invalid) this._hasInteracted = false;
    }
    const aria = control.getAttribute('aria-invalid');
    if (aria !== this._writtenAriaInvalid) {
      this._pageInvalid = aria === 'true' || (setOnField && this.invalid);
    }

    const invalid =
      this._pageInvalid || (this._hasInteracted && (fails ?? this._failsConstraints()));
    // `invalid` reflects to the host; CSS reveals `.l-error` from there.
    this.invalid = this._shownInvalid = invalid;
    if (invalid && aria !== 'true') control.setAttribute('aria-invalid', 'true');
    else if (!invalid && aria === 'true') control.removeAttribute('aria-invalid');
    this._writtenAriaInvalid = control.getAttribute('aria-invalid');

    this._syncAlert();
    this._linkMessages(control);
  }

  /**
   * `role="alert"` announces the error as it shows; the message is a plain
   * element with no JS of its own. Set again only once hidden: put on a visible
   * message, the role would announce it.
   */
  private _syncAlert() {
    if (!this.invalid) this._isQuiet = false;
    const error = this._error;
    if (!error) return;
    if (this._isQuiet) {
      if (error === this._alert) error.removeAttribute('role');
      this._alert = null;
    } else if (!error.hasAttribute('role')) {
      error.setAttribute('role', 'alert');
      this._alert = error;
    }
  }

  /** Lists the hint, and the error while it shows, after the ids of the page. */
  private _linkMessages(control: HTMLElement) {
    const current = control.getAttribute('aria-describedby') ?? '';
    const messages = new Set([this._hint?.id, this._error?.id]);
    const ids = current
      .split(/\s+/)
      .filter((id) => id && !this._linkedIds.has(id) && !messages.has(id));
    this._linkedIds.clear();
    for (const message of [this._hint, this.invalid ? this._error : null]) {
      if (!message?.id) continue;
      ids.push(message.id);
      this._linkedIds.add(message.id);
    }
    const next = ids.join(' ');
    if (next === current) return;
    if (next) control.setAttribute('aria-describedby', next);
    else control.removeAttribute('aria-describedby');
  }
}
