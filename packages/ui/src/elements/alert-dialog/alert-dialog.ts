import { html, nothing, unsafeCSS, type PropertyValues } from 'lit';
// Only the spinner fragment needs the static tag function; the outer template
// stays on lit's `html` so `renderFooter()` keeps the return type `Dialog`
// declares. A static-html result nests inside a regular one just fine.
import { html as staticHtml } from 'lit/static-html.js';
import { property } from 'lit/decorators.js';
import { cls } from '../../registry.js';
import { staticTag } from '../../static-tag.js';
import hostStyles from '../../shared/styles/host.styles.js';
import visuallyHiddenStyles from '../../shared/styles/visually-hidden.styles.js';
import { HasSlotController } from '../../shared/controllers/has-slot-controller.js';
import { LocalizeController } from '../../shared/localize.js';
import { Dialog } from '../dialog/dialog.js';
import dialogStyles from '../dialog/dialog.styles.js';
import buttonStyles from '../../shared/styles/button-core.styles.js';
import rawAlertStyles from './alert-dialog.shadow.css?inline';
import '../spinner/index.js';
import { ConfirmEvent, CancelEvent } from './events.js';
export { ConfirmEvent, CancelEvent } from './events.js';

// The built-in actions render as `.l-button`, styled inside the shadow root from
// the SAME shared button-core as the light-DOM `.l-button` (single source of
// truth — no copy to drift). alert-dialog.shadow.css adds only the dialog layout.
// The class is emitted through `cls('button')` so it tracks a renamed
// `cssPrefix` — button-core.css ships as a real CSS file the consumer's postcss
// re-prefixes, and a static literal would desync from it (see button-core.css).
const alertStyles = unsafeCSS(rawAlertStyles);

export type AlertDialogVariant = 'danger';

/**
 * @summary A dialog that asks the user to confirm an action.
 *
 * An interruptive confirmation dialog built on `<l-dialog>`. Renders its own
 * cancel/confirm actions and exposes `role="alertdialog"`. Use it to confirm a
 * consequential action (delete, publish, discard) — not for generic content.
 *
 * Open and close by toggling the `open` property (or the `--show` / `--hide`
 * Invoker commands). The dialog closes automatically when the user picks an
 * action, unless the matching `confirm` / `cancel` event is canceled.
 *
 * @slot - Description text. Provides the dialog's accessible description.
 * @slot title - Custom heading element. Overrides the default `<h2>` rendered from the `title` property. Also provides the dialog's accessible name.
 * @slot cancel - Replaces the built-in cancel action. Keep it focusable.
 * @slot confirm - Replaces the built-in confirm action, e.g. with a link. Keep it focusable.
 *
 * @csspart dialog - The native `<dialog>` element.
 * @csspart header - The header wrapper containing the title.
 * @csspart title - The dialog title heading.
 * @csspart body - The body wrapper around the description.
 * @csspart footer - The footer wrapper around the actions.
 * @csspart button - Both built-in action buttons.
 * @csspart cancel - The built-in cancel button.
 * @csspart confirm - The built-in confirm button.
 *
 * @cssproperty [--width=31rem] - Dialog width.
 * @cssproperty [--border-radius=6px] - Dialog border radius.
 * @cssproperty [--padding=1.5rem] - Space around the content: the header, the body and the sides of the footer take it.
 * @cssproperty [--header-padding=var(--padding) var(--padding) 0.5rem] - Padding of the header alone, one to four lengths as in `padding`.
 * @cssproperty [--body-padding=0 var(--padding) var(--padding)] - Padding of the description alone, one to four lengths as in `padding`.
 * @cssproperty [--footer-padding=1rem var(--padding)] - Padding of the action bar alone, one to four lengths as in `padding`.
 * @cssproperty [--show-duration=200ms] - Open transition duration.
 * @cssproperty [--hide-duration=150ms] - Close transition duration.
 * @cssproperty [--easing=cubic-bezier(0.32, 0.72, 0, 1)] - Timing function of the open and close transitions, backdrop included.
 * @cssproperty [--backdrop-color=var(--l-backdrop-strong)] - Backdrop color.
 * @cssproperty [--backdrop-blur=2px] - Backdrop blur amount (any CSS length).
 * @cssproperty [--shadow=none] - Drop shadow of the dialog panel (any `box-shadow` value). Raise it when the backdrop is light, where the panel edge would otherwise fade into the page.
 *
 * @event confirm - Fired when the user accepts, never while `loading`. Cancelable — `preventDefault()` keeps it open for async work.
 * @event cancel - Fired when the user dismisses (cancel action, Escape). Cancelable — `preventDefault()` keeps it open; the browser still closes it when Escape is pressed several times in a row.
 * @event show - Fired when the dialog is about to open. Cancelable.
 * @event hide - Fired when the dialog is about to close via the `open` property. Cancelable. (The confirm, cancel, and Escape paths close natively and emit `confirm`/`cancel` instead of `hide`.)
 * @event after-show - Fired after the open animation completes. Not cancelable.
 * @event after-hide - Fired after the close animation completes. Not cancelable.
 *
 * @command --show - Sets `open = true`.
 * @command --hide - Sets `open = false`.
 *
 * @omit attribute light-dismiss
 * @omit slot footer
 *
 * @customElement l-alert-dialog
 */
// oxlint-disable-next-line typescript/no-unsafe-declaration-merging -- typed addEventListener overloads merged below.
export class AlertDialog extends Dialog {
  static override styles = [
    hostStyles,
    dialogStyles,
    buttonStyles,
    visuallyHiddenStyles,
    alertStyles,
  ];

  /** Label for the confirm action. Defaults to the localized "Confirm". */
  @property({ attribute: 'confirm-text' })
  confirmText = '';

  /** Label for the cancel action. Defaults to the localized "Cancel". */
  @property({ attribute: 'cancel-text' })
  cancelText = '';

  /** Visual variant. `danger` renders the built-in confirm action in solid red. */
  @property({ reflect: true })
  variant?: AlertDialogVariant;

  /** Show a busy state on the confirm action (spinner + `aria-disabled`) and
   *  announce it. No `confirm` fires meanwhile, from a slotted action either;
   *  the cancel action stays operable as an escape hatch. */
  @property({ type: Boolean, reflect: true })
  loading = false;

  private _localize = new LocalizeController(this);

  protected override get _role() {
    return 'alertdialog';
  }

  // Wire aria-describedby to the body only when it actually has content, so a
  // title-only confirmation doesn't advertise an empty description.
  private _bodyContent = new HasSlotController(this, '[default]');
  protected override get _bodyId() {
    return this._bodyContent.test('[default]') ? 'description' : '';
  }

  // Alert dialogs are interruptive: they are never dismissable by clicking
  // outside, so the inherited `light-dismiss` is forced off (a vetoed dismissal
  // gesture must go through an explicit action).
  protected override willUpdate(changed: PropertyValues<this>) {
    super.willUpdate(changed);
    if (this.lightDismiss) this.lightDismiss = false;
  }

  // A file input fires a `cancel` of its own when its picker is dismissed, and
  // that one bubbles: slotted in the body, it would read as the user turning the
  // question down. The inherited listener ignores it; stop it here as well, before
  // the host, whose own event has the same name.
  override firstUpdated() {
    super.firstUpdated();
    this.dialog.addEventListener('cancel', (e) => {
      if (e.target !== this.dialog) e.stopPropagation();
    });
  }

  // Native Escape / close request → cancel intent. Close here rather than let the
  // browser do it after the event: a page that removes the element on `cancel`
  // (a `v-if`) does so in a microtask, before the native close, and the focus
  // would be lost instead of returning to the trigger.
  protected override _onCancel(e: Event) {
    e.preventDefault();
    if (this.dispatchEvent(new CancelEvent())) this._close();
  }

  // Focus the least destructive action on open: an author `[autofocus]`, else
  // the slotted cancel action, else the built-in cancel button (in shadow DOM,
  // so the base light-DOM lookup can't reach it). Try each in order and keep the
  // first that actually takes focus — this skips a non-focusable slotted cancel
  // without rejecting a focusable one that reports `tabIndex === -1` (a custom
  // element with `delegatesFocus`, `<div role="button" tabindex="0">`, etc.).
  //
  // On a short viewport the whole panel scrolls (dialog.shadow.css): focusing the cancel
  // action, at the very end, would hide the title and the consequence. Start at
  // the top, with the focus on the panel, like `l-dialog`.
  protected override _focusInitial() {
    const panel = this.dialog;
    if (!this.querySelector('[autofocus]') && panel.scrollHeight > panel.clientHeight) {
      panel.focus({ preventScroll: true });
      panel.scrollTop = 0;
      return;
    }
    const candidates = [
      this.querySelector<HTMLElement>('[autofocus]'),
      this.querySelector<HTMLElement>('[slot="cancel"]'),
      this.renderRoot.querySelector<HTMLElement>('[data-cancel]'),
    ];
    for (const el of candidates) {
      if (!el || el.matches('[disabled], [aria-disabled="true"]')) continue;
      el.focus({ preventScroll: true });
      // `document.activeElement` resolves to the shadow host when focus lands
      // inside an open shadow root, so this also covers delegatesFocus.
      if (el === document.activeElement || el.contains(document.activeElement)) {
        el.scrollIntoView({ block: 'nearest' });
        return;
      }
    }
  }

  private _close() {
    // Close natively rather than via `open = false` so we don't also emit the
    // inherited cancelable `hide` — `confirm` / `cancel` are the intent events.
    if (this.dialog.open) this._closePanel();
  }

  // Activate an action unless its control is disabled.
  private _activate(el: Element, event: ConfirmEvent | CancelEvent) {
    if (el.matches('[disabled], [aria-disabled="true"]')) return;
    if (this.dispatchEvent(event)) this._close();
  }

  // Single delegated handler covering both the built-in buttons (marked with
  // `data-confirm` / `data-cancel`) and slotted replacements (`slot="confirm"` /
  // `slot="cancel"`). `composedPath()` flattens across the slot boundary, so a
  // click on light-DOM slotted content still resolves here.
  //
  // Only the first click of a double click counts (`detail` is its rank, 0 from the
  // keyboard): the dialog opens on the first click of the trigger, and the second
  // one would press the action that just appeared under the pointer.
  //
  // Confirming also respects `loading` via the property — immune to render timing,
  // so a fast second click in the window before `aria-disabled` is flushed can't
  // fire a duplicate confirm mid-async, and true of a slotted action too, which
  // carries no disabled state unless the author adds one.
  //
  // An ignored click is canceled as well: a slotted link would still be followed.
  private _onFooterClick = (e: MouseEvent) => {
    if (e.detail > 1) {
      e.preventDefault();
      return;
    }
    for (const node of e.composedPath()) {
      if (node === e.currentTarget) break;
      if (!(node instanceof Element)) continue;
      if (node.matches('[slot="confirm"], [data-confirm]')) {
        if (this.loading) e.preventDefault();
        else this._activate(node, new ConfirmEvent());
        return;
      }
      if (node.matches('[slot="cancel"], [data-cancel]'))
        return this._activate(node, new CancelEvent());
    }
  };

  protected override renderFooter() {
    const confirmVariant = this.variant === 'danger' ? 'destructive' : 'primary';
    const spinnerTag = staticTag('spinner');
    return html`
      <div
        part="footer"
        @click=${this._onFooterClick}
      >
        <slot name="cancel">
          <button
            part="button cancel"
            class=${cls('button')}
            type="button"
            data-cancel
          >
            ${this.cancelText || this._localize.term('cancel')}
          </button>
        </slot>
        <slot name="confirm">
          <button
            part="button confirm"
            class=${cls('button')}
            type="button"
            data-confirm
            data-variant=${confirmVariant}
            aria-disabled=${this.loading ? 'true' : nothing}
            aria-busy=${this.loading ? 'true' : nothing}
          >
            ${
              this.loading
                ? staticHtml`<${spinnerTag} aria-hidden="true"></${spinnerTag}>`
                : nothing
            }
            ${this.confirmText || this._localize.term('confirm')}
          </button>
        </slot>
        <div
          class=${cls('visually-hidden')}
          role="status"
        >
          ${this.loading ? this._localize.term('loading') : nothing}
        </div>
      </div>
    `;
  }
}

// `cancel` collides with lib.dom's event maps, so it cannot join the global map
// (`confirm` does, in events.ts). Declaration-merge typed listener overloads for
// both onto the element instead — must come after the class so the CEM analyzer
// reads the class first.
export interface AlertDialog {
  addEventListener(
    type: 'confirm',
    listener: (this: AlertDialog, ev: ConfirmEvent) => void,
    options?: boolean | AddEventListenerOptions,
  ): void;
  addEventListener(
    type: 'cancel',
    listener: (this: AlertDialog, ev: CancelEvent) => void,
    options?: boolean | AddEventListenerOptions,
  ): void;
  addEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject,
    options?: boolean | AddEventListenerOptions,
  ): void;
  removeEventListener(
    type: 'confirm',
    listener: (this: AlertDialog, ev: ConfirmEvent) => void,
    options?: boolean | EventListenerOptions,
  ): void;
  removeEventListener(
    type: 'cancel',
    listener: (this: AlertDialog, ev: CancelEvent) => void,
    options?: boolean | EventListenerOptions,
  ): void;
  removeEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject,
    options?: boolean | EventListenerOptions,
  ): void;
}
