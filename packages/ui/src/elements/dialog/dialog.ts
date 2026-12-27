import { html, nothing, type PropertyValues } from 'lit';
import { property, query, state } from 'lit/decorators.js';
import { LuxenElement } from '../../shared/luxen-element.js';
import { HasSlotController } from '../../shared/controllers/has-slot-controller.js';
import { focusFirst } from '../../shared/focus-first.js';
import { ShowEvent } from '../../events/show.js';
import { AfterShowEvent } from '../../events/after-show.js';
import { HideEvent } from '../../events/hide.js';
import { AfterHideEvent } from '../../events/after-hide.js';
import hostStyles from '../../shared/styles/host.styles.js';
import styles from './dialog.styles.js';

interface CommandEventLike extends Event {
  command: string;
  source: Element | null;
}

const supportsClosedBy =
  typeof HTMLDialogElement !== 'undefined' && 'closedBy' in HTMLDialogElement.prototype;

// Whether the browser keeps a native dialog on screen while its closing
// transition runs. Firefox and Safari hide it at once: `_playExit()` stands in.
const animatesNativeClose = typeof CSS !== 'undefined' && CSS.supports('overlay', 'auto');

// Native <dialog> doesn't lock body scroll. Inject a global rule that uses
// `:has()` to freeze the root scroll container whenever any modal l-dialog
// is open. Purely declarative — no manual lock/unlock bookkeeping.
// Symbol guard makes the injection idempotent across HMR reloads.
//
// `scrollbar-gutter: stable` only applies to centered modals — it prevents
// the page behind from shifting horizontally when the scrollbar disappears.
// Edge-attached modals (drawers) opt out via `data-modal="edge"`: a reserved
// gutter would push the drawer off the actual viewport edge.
const SCROLL_LOCK_SHEET = Symbol.for('luxen-dialog-scroll-lock');
if (typeof document !== 'undefined' && !(SCROLL_LOCK_SHEET in document)) {
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(`
    html:has([data-modal]) { overflow: hidden; }
    html:has([data-modal="centered"]) { scrollbar-gutter: stable; }
  `);
  document.adoptedStyleSheets.push(sheet);
  Object.defineProperty(document, SCROLL_LOCK_SHEET, { value: sheet });
}

// The dialogs shown as modal, so that one put back in the page returns to its
// place among them: the browser only knows how to show a dialog on top.
const shown = new Set<Dialog>();
let openings = 0;

/** The focused element, inside shadow roots too. */
function focusedElement(): HTMLElement | null {
  let el = document.activeElement;
  while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement;
  return el as HTMLElement | null;
}

/**
 * @summary Shows content in a modal window that blocks the rest of the page.
 *
 * A modal dialog rendered in the top layer via the native `<dialog>` element.
 *
 * Open and close by toggling the `open` property (or the `--show` / `--hide`
 * Invoker commands). There are no public `show()` / `close()` methods.
 *
 * @slot - Body content.
 * @slot title - Custom heading element. Overrides the default `<h2>` rendered from the `title` property. Also provides the dialog's accessible name.
 * @slot close - Close button (typically `<button class="l-close">`).
 * @slot footer - Footer actions.
 *
 * @csspart dialog - The native `<dialog>` element.
 * @csspart header - The header wrapper containing the title and close slot.
 * @csspart title - The dialog title heading.
 * @csspart body - The body wrapper around the default slot.
 * @csspart footer - The footer wrapper around the footer slot.
 *
 * @cssproperty [--width=31rem] - Dialog width.
 * @cssproperty [--border-radius=6px] - Dialog border radius.
 * @cssproperty [--padding=1.5rem] - Space around the content: the header, the body and the footer take it. Set to `0` to remove all internal spacing (e.g. for edge-to-edge media).
 * @cssproperty [--header-padding] - Padding of the header alone, one to four lengths as in `padding`. Follows `--padding` by default.
 * @cssproperty [--body-padding] - Padding of the body alone, one to four lengths as in `padding`. Follows `--padding` by default. The body cuts what sticks out of it: with `0`, leave `4px` around a control that touches its edge, for its focus ring.
 * @cssproperty [--footer-padding] - Padding of the footer alone, one to four lengths as in `padding`. Follows `--padding` by default.
 * @cssproperty [--show-duration=200ms] - Open transition duration.
 * @cssproperty [--hide-duration=150ms] - Close transition duration.
 * @cssproperty [--easing=cubic-bezier(0.32, 0.72, 0, 1)] - Timing function of the open and close transitions, backdrop included.
 * @cssproperty [--backdrop-color=var(--l-backdrop)] - Backdrop color.
 * @cssproperty [--backdrop-blur=0] - Backdrop blur amount (any CSS length). `0` means no blur; set e.g. `4px` for a subtle frost.
 * @cssproperty [--shadow=none] - Drop shadow of the dialog panel (any `box-shadow` value). Raise it when the backdrop is light, where the panel edge would otherwise fade into the page.
 *
 * @event show - Fired when the dialog is about to open. Cancelable — call `event.preventDefault()` to keep it closed.
 * @event after-show - Fired after the open animation completes. Not cancelable.
 * @event hide - Fired when the dialog is about to close. Cancelable — call `event.preventDefault()` to keep it open. The browser still closes it when Escape is pressed several times in a row, and so does the closing of an enclosing dialog or drawer.
 * @event after-hide - Fired after the close animation completes. Not cancelable.
 *
 * @command --show - Sets `open = true`.
 * @command --hide - Sets `open = false`.
 *
 * @customElement l-dialog
 */
export class Dialog extends LuxenElement {
  static styles = [hostStyles, styles];

  /** Title rendered in the header and used as the accessible name. */
  @property()
  title = '';

  /** Whether the element is open. */
  @property({ type: Boolean, reflect: true })
  open = false;

  /** Close when the backdrop is clicked. */
  @property({ type: Boolean, reflect: true, attribute: 'light-dismiss' })
  lightDismiss = false;

  /** Hide the header entirely (title and close slot). */
  @property({ type: Boolean, reflect: true, attribute: 'without-header' })
  withoutHeader = false;

  // Tracks whether the footer slot has content, so the footer row can collapse
  // when empty (toggles `data-empty` below). A controller drives this because
  // `:host(:has(> [slot='footer']))` is invalid — `:has()` can't be nested in
  // `:host()`, so browsers drop the whole rule.
  private _slots = new HasSlotController(this, 'footer');

  @query('dialog')
  dialog!: HTMLDialogElement;

  @query('[part="body"]')
  private _body!: HTMLElement;

  // Whether the body overflows and scrolls. A scrolling body becomes a named,
  // focusable region so a keyboard user can scroll text that holds no control
  // (WCAG 2.1.1), and a screen reader announces it on focus. Chrome and Firefox
  // already focus such a scroller on their own, but with no role or name, and
  // Safari does not focus it at all.
  @state()
  private _bodyScrolls = false;

  // Watches the body box and each slotted element: the body's height is capped
  // by the dialog, so content growing inside it changes only the children's
  // size, not the body's. The first callback after opening also does the
  // initial measure, since a closed dialog is `display: none`.
  private _bodyObserver?: ResizeObserver;

  // Drives the scroll-lock stylesheet: `centered` reserves the scrollbar
  // gutter (no page shift); `edge` skips it (drawers sit flush to the edge).
  protected _modalKind: 'centered' | 'edge' = 'centered';

  // Subclass seams (defaults keep `l-dialog` unchanged). `alert-dialog`
  // overrides these to expose `role="alertdialog"` and wire `aria-describedby`
  // to the body. `_bodyId` drives both the body's `id` and `aria-describedby`,
  // so the association can't drift; an empty string emits neither.
  protected get _role(): string {
    return '';
  }
  protected get _bodyId(): string {
    return '';
  }

  private _mouseDownTarget: EventTarget | null = null;

  private _commandListener: EventListenerObject = {
    handleEvent: (e: Event) => this._onCommand(e as CommandEventLike),
  };

  // The panel takes the focus itself when it holds no control, or scrolls as a
  // whole. Safari counts that focus as visible after a tap or a click, which
  // focuses no button there, so the panel would draw its ring on a phone. The last
  // input before opening decides instead: a panel opened by a pointer carries
  // `data-pointer-opened`, and dialog.shadow.css draws no ring on it until a key is
  // pressed. A keyboard opening keeps the ring, a shortcut pressed with the
  // focus on the page included. Listened on the document in the capture
  // phase, so a handler that stops the event still counts.
  private _lastInput: 'keyboard' | 'pointer' = 'pointer';

  private _onDocumentKeyDown = (e: KeyboardEvent) => {
    // A modifier alone is no keyboard use: it may start a pointer gesture.
    if (e.key === 'Shift' || e.key === 'Control' || e.key === 'Alt' || e.key === 'Meta') return;
    this._lastInput = 'keyboard';
    this.dialog?.removeAttribute('data-pointer-opened');
  };

  private _onDocumentPointerDown = () => {
    this._lastInput = 'pointer';
  };

  // --- Lifecycle ---

  connectedCallback() {
    super.connectedCallback();
    this.addEventListener('command', this._commandListener);
    document.addEventListener('keydown', this._onDocumentKeyDown, true);
    document.addEventListener('pointerdown', this._onDocumentPointerDown, true);
    // Reconnected after a move in the DOM: the observer was dropped on
    // disconnect, and `firstUpdated()` does not run again.
    if (this.hasUpdated) {
      this._observeBody();
      this._restoreModal();
    }
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this.removeEventListener('command', this._commandListener);
    document.removeEventListener('keydown', this._onDocumentKeyDown, true);
    document.removeEventListener('pointerdown', this._onDocumentPointerDown, true);
    this._bodyObserver?.disconnect();
    this._bodyObserver = undefined;
    shown.delete(this);
  }

  firstUpdated() {
    // Only the panel's own events. The content may fire some under the same
    // names: a file input fires a bubbling `cancel` when its picker is dismissed.
    this.dialog.addEventListener('cancel', (e) => {
      if (e.target === this.dialog) this._onCancel(e);
    });
    // `close` comes up to a frame after the closing: reopened by then, the
    // dialog must not follow it.
    this.dialog.addEventListener('close', (e) => {
      if (e.target === this.dialog && !this.dialog.open) this._onNativeClose();
    });
    this.dialog.addEventListener('mousedown', (e) => {
      this._mouseDownTarget = e.target;
    });
    this.dialog.addEventListener('click', (e) => this._onDialogClick(e));
    this._observeBody();
  }

  updated(changed: PropertyValues<this>) {
    if (!changed.has('open')) return;

    if (this.open && !this.dialog.open) {
      // Opening — cancelable. Revert the property if consumer prevents.
      if (!this.dispatchEvent(new ShowEvent())) {
        // Defer the revert so it lands outside the current update cycle and
        // doesn't schedule a new update from inside updated().
        queueMicrotask(() => {
          this.open = false;
        });
        return;
      }
      this._endExit();
      this.setAttribute('data-modal', this._modalKind);
      this.dialog.toggleAttribute('data-pointer-opened', this._lastInput === 'pointer');
      this.dialog.showModal();
      this._opening = ++openings;
      shown.add(this);
      this._focusInitial();
      void this._emitAfter('after-show');
    } else if (!this.open && this.dialog.open) {
      // Closing — cancelable. Revert the property if consumer prevents.
      if (!this.dispatchEvent(new HideEvent())) {
        // Defer the revert so it lands outside the current update cycle and
        // doesn't schedule a new update from inside updated().
        queueMicrotask(() => {
          this.open = true;
        });
        return;
      }
      const inner = this._closeInner();
      this._closePanel();
      // After this one, so that they still show above it.
      for (const el of inner) el._playExit();
      // `after-hide` is emitted from `_onNativeClose` (runs for every close path).
    }
  }

  // --- Event handlers ---

  // Custom commands on a custom element must start with `--`.
  // Built-in commands like "close" are reserved for native elements
  // and won't fire here.
  private _onCommand(e: CommandEventLike) {
    switch (e.command) {
      case '--hide':
        this.open = false;
        break;
      case '--show':
        this.open = true;
        break;
    }
  }

  // Fires on Escape and on `closedby="any"` close requests.
  // Does NOT fire when script calls `.close()`, so `updated()`'s cancelable
  // `hide` emit doesn't collide with this one.
  protected _onCancel(e: Event) {
    if (!this.dispatchEvent(new HideEvent())) {
      e.preventDefault();
      return;
    }
    if (animatesNativeClose) return;
    // Close here rather than let the browser do it after the event: the exit has
    // to start in the same frame, or the panel would blink.
    e.preventDefault();
    this._closePanel();
  }

  /** Closes the native dialog and plays its exit. Fires no `hide`. */
  protected _closePanel() {
    this._closeNative();
    this._playExit();
  }

  private _closeNative() {
    if (!animatesNativeClose) {
      // Keeps the panel displayed, as it was, until `_playExit()`: hidden even for
      // a moment, the CSS animations of its content would play again.
      this.dialog.toggleAttribute('data-closing', true);
      this.dialog.inert = true;
      // Safari only knows what is inert once the style is computed, on a panel
      // still displayed: otherwise `showPopover()` moves the focus into it.
      this.dialog.getBoundingClientRect();
    }
    this.dialog.close();
  }

  // WORKAROUND, to remove once every browser supports the `overlay` property:
  // Firefox and Safari hide a native dialog as soon as it closes, whatever its
  // transitions. The dialog is closed for good first, so the focus is back on the
  // trigger and the page usable at once, as in Chrome. The panel then comes back
  // as an inert popover, in the top layer but not modal, for the time of the exit
  // transition (`:popover-open` in dialog.shadow.css). `inert` also keeps
  // `showPopover()` from moving the focus into the panel.
  private _playExit() {
    if (animatesNativeClose) return;
    if (!this.isConnected || this.dialog.open) {
      this._endExit();
      return;
    }
    this.dialog.popover = 'manual';
    this.dialog.showPopover();
    this.dialog.removeAttribute('data-closing');
    // Reduced motion, or a duration of 0: nothing to wait for.
    if (this._exitAnimations().length === 0) {
      this._endExit();
      return;
    }
    // Safari may take 100ms to compute the style of a large page that is no
    // longer inert, with the transition already running: half of it would be
    // skipped. Start it again on the first frame displayed.
    requestAnimationFrame(() => {
      if (!this.dialog.popover) return;
      for (const animation of this.dialog.getAnimations({ subtree: true })) {
        if (animation.playState === 'running') animation.currentTime = 0;
      }
    });
  }

  // The animations a page puts on `::part(dialog)` are left out: an endless one
  // would hold the dialog, and the scroll of the page, for ever.
  private _exitAnimations(): Animation[] {
    return this.dialog.getAnimations().filter((a) => !(a instanceof CSSAnimation));
  }

  private _endExit() {
    this.dialog.removeAttribute('data-closing');
    // Hides it too.
    this.dialog.removeAttribute('popover');
    this.dialog.inert = false;
  }

  private _onNativeClose() {
    this.open = false;
    shown.delete(this);
    void this._emitAfter('after-hide');
  }

  // Rank of the last opening among all the dialogs of the page.
  private _opening = 0;

  // The browser takes a dialog removed from the page out of the modal state but
  // leaves it open: put back (a list reordered by a framework), it would be
  // drawn under the page, with the scroll locked and nothing inert. Not a new
  // opening, so no `show` event.
  //
  // `showModal()` puts it on top, so the dialogs opened after it are shown again
  // above it. Each one is closed first, from the top down, while its trigger can
  // still take the focus back: that is the element the browser will return to
  // when it closes for good. Their late `close` events find them open and are
  // ignored (`firstUpdated()`).
  private _restoreModal() {
    if (!this.open || !this.dialog.open || this.dialog.matches(':modal')) return;
    const above = [...shown]
      .filter((el) => el._opening > this._opening && el.dialog.matches(':modal'))
      .sort((a, b) => a._opening - b._opening);
    const focused = focusedElement();
    const triggers = new Map<Dialog, HTMLElement | null>();
    for (const el of [...above].reverse()) {
      el.dialog.close();
      triggers.set(el, focusedElement());
    }

    this.dialog.removeAttribute('open');
    this.dialog.showModal();
    shown.add(this);
    for (const el of above) {
      triggers.get(el)?.focus({ preventScroll: true });
      el.dialog.showModal();
      // Already on screen: neither fades nor slides in again.
      for (const animation of el.dialog.getAnimations({ subtree: true })) {
        if (animation instanceof CSSTransition) animation.finish();
      }
    }

    const top = above[above.length - 1] ?? this;
    if (top !== this) focused?.focus({ preventScroll: true });
    const { activeElement } = top.getRootNode() as Document | ShadowRoot;
    if (!top.contains(activeElement)) top._focusInitial();
  }

  // An open dialog inside this one disappears with it but would stay modal: the
  // page would keep its scroll lock and take no focus. Innermost first, so that
  // focus goes back through each trigger. `hide` tells the page, but cannot be
  // vetoed here: this dialog is already closing. Returns them outermost first,
  // their exit still to be played.
  private _closeInner(): Dialog[] {
    const closed: Dialog[] = [];
    for (const el of [...this.querySelectorAll('[data-modal]')].reverse()) {
      if (!(el instanceof Dialog) || !el.dialog.open) continue;
      el.dispatchEvent(new HideEvent());
      el._closeNative();
      closed.unshift(el);
    }
    return closed;
  }

  private _onDialogClick(e: MouseEvent) {
    // With `dialog { padding: 0 }`, `e.target === this.dialog` only fires
    // for backdrop clicks. The mousedown guard prevents drag-out dismissal.
    const clickedBackdrop = e.target === this.dialog && this._mouseDownTarget === this.dialog;
    this._mouseDownTarget = null;
    if (!clickedBackdrop) return;

    if (this.lightDismiss) {
      // When `supportsClosedBy`, the native `closedby="any"` already closed.
      if (!supportsClosedBy) this.open = false;
      return;
    }
    this._nudgeDismiss();
  }

  private _nudgeAnimation?: Animation;

  private _nudgeDismiss() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    this._nudgeAnimation?.cancel();
    this._nudgeAnimation = this.dialog.animate(
      [{ transform: 'scale(1)' }, { transform: 'scale(1.02)' }, { transform: 'scale(1)' }],
      { duration: 250, easing: 'ease-in-out' },
    );
  }

  // Awaits every active animation on the dialog (transitions + @keyframes)
  // and then emits. Resolves immediately when no animations are running,
  // which covers `prefers-reduced-motion` and consumers that zero the
  // duration custom properties — cases where `transitionend` never fires.
  // Waits one frame first so @starting-style transitions have registered.
  // Opening or closing again meanwhile takes over: the earlier call stops there.
  private _afterRun = 0;

  private async _emitAfter(name: 'after-show' | 'after-hide') {
    const run = ++this._afterRun;
    await new Promise((r) => requestAnimationFrame(() => r(null)));
    const anims = name === 'after-hide' ? this._exitAnimations() : this.dialog.getAnimations();
    await Promise.all(anims.map((a) => a.finished.catch(() => {})));
    if (run !== this._afterRun || (name === 'after-show') !== this.dialog.open) return;
    // Released only now: the page's scrollbar coming back during the animation
    // would shift a drawer that sits on that side.
    if (name === 'after-hide') {
      this._endExit();
      this.removeAttribute('data-modal');
    }
    this.dispatchEvent(name === 'after-show' ? new AfterShowEvent() : new AfterHideEvent());
  }

  private _observeBody() {
    this._bodyObserver ??= new ResizeObserver(() => this._syncBodyScrolls());
    this._bodyObserver.disconnect();
    this._bodyObserver.observe(this._body);
    const slot = this._body.querySelector('slot')!;
    for (const el of slot.assignedElements()) this._bodyObserver.observe(el);
  }

  private _syncBodyScrolls() {
    // A closed dialog is `display: none`: both heights read 0, so it never
    // counts as scrolling.
    this._bodyScrolls = this._body.scrollHeight > this._body.clientHeight;
  }

  // Runs right after `showModal()`. Subclasses (alert-dialog) override it to
  // start from a shadow-DOM target.
  //
  // WORKAROUND, to remove once browsers do it: `showModal()` should focus the
  // `[autofocus]` element, else the first focusable one, but the HTML focusing
  // steps do not look into slots, where every control of this dialog is.
  // Firefox and Safari then focus the panel. Chrome looks into slots, against
  // the specification, and no longer does with its experimental web platform
  // features on.
  // - Specification: https://github.com/whatwg/html/issues/9245, fixed by
  //   https://github.com/whatwg/html/pull/11088 (open as of December 2026)
  // - First focusable element, Safari: https://bugs.webkit.org/show_bug.cgi?id=255507
  // - `[autofocus]`, Safari: https://bugs.webkit.org/show_bug.cgi?id=317979
  // - `[autofocus]`, Firefox: https://bugzilla.mozilla.org/show_bug.cgi?id=2050985
  // When all three engines pass the "Focus management" tests of
  // dialog.browser.test.ts without it, delete the `[autofocus]` and
  // `focusFirst()` parts, and shared/focus-first.ts. The short-viewport part is
  // a choice of ours: it stays.
  protected _focusInitial() {
    const target = this.querySelector<HTMLElement>('[autofocus]');
    if (target) {
      target.focus({ preventScroll: true });
      // Firefox has already focused the panel at its top, so `preventScroll`
      // would leave a target at the end of a scrolling panel out of view.
      target.scrollIntoView({ block: 'nearest' });
      return;
    }
    // On a short viewport the whole panel scrolls (dialog.shadow.css). The first
    // control can be a footer action at the very end: the reader would start at
    // the bottom. Start at the top instead, with focus on the panel itself: the
    // arrow and Page keys scroll it, and Tab still reaches the first control.
    const panel = this.dialog;
    if (panel.scrollHeight > panel.clientHeight) {
      panel.focus({ preventScroll: true });
      panel.scrollTop = 0;
      return;
    }
    // A scrolling body is a Tab stop (`_bodyScrolls`), but the observer that
    // makes it one has not run yet.
    if (this._body.scrollHeight > this._body.clientHeight) this._body.tabIndex = 0;
    // The last input decides whether the ring shows, as for the panel
    // (`_lastInput`). Chrome has already focused a slotted control, and focusing
    // that same control again would not bring its ring back: start from the panel.
    panel.focus({ preventScroll: true });
    focusFirst(panel, this._lastInput === 'keyboard');
  }

  // The header and footer rows are plain <div>s, not <header> / <footer>:
  // inside a dialog those elements are exposed as the page-level `banner` and
  // `contentinfo` landmarks.
  //
  // The empty `title` on the panel cancels the host's `title` attribute for
  // everything inside it: without it the browser shows the dialog title as a
  // native tooltip wherever the pointer rests, panel and backdrop included.
  render() {
    const closedby = this.lightDismiss && supportsClosedBy ? 'any' : nothing;
    return html`
      <dialog
        part="dialog"
        tabindex="-1"
        title=""
        role=${this._role || nothing}
        closedby=${closedby}
        aria-labelledby=${this.withoutHeader ? nothing : 'title-area'}
        aria-label=${this.title || nothing}
        aria-describedby=${this._bodyId || nothing}
      >
        ${
          this.withoutHeader
            ? nothing
            : html`
                <div part="header">
                  <slot
                    name="title"
                    id="title-area"
                  >
                    ${this.title ? html`<h2 part="title">${this.title}</h2>` : nothing}
                  </slot>
                  <slot name="close"></slot>
                </div>
              `
        }
        <div
          part="body"
          id=${this._bodyId || nothing}
          tabindex=${this._bodyScrolls ? '0' : nothing}
          role=${this._bodyScrolls ? 'region' : nothing}
          aria-labelledby=${this._bodyScrolls && !this.withoutHeader ? 'title-area' : nothing}
          aria-label=${this._bodyScrolls && this.withoutHeader && this.title ? this.title : nothing}
        >
          <slot @slotchange=${() => this._observeBody()}></slot>
        </div>
        ${this.renderFooter()}
      </dialog>
    `;
  }

  // Footer row. Overridden by subclasses (alert-dialog) to render their own
  // actions in place of the default `footer` slot.
  protected renderFooter() {
    return html`
      <div
        part="footer"
        ?data-empty=${!this._slots.test('footer')}
      >
        <slot name="footer"></slot>
      </div>
    `;
  }
}
