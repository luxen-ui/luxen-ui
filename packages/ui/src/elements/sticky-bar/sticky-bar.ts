import { html, unsafeCSS, type PropertyValues } from 'lit';
import { LuxenElement } from '../../shared/luxen-element.js';
import { property } from 'lit/decorators.js';
import { ShowEvent } from '../../events/show.js';
import { AfterShowEvent } from '../../events/after-show.js';
import { HideEvent } from '../../events/hide.js';
import { AfterHideEvent } from '../../events/after-hide.js';
import hostStyles from '../../shared/styles/host.styles.js';
import { modalOver } from '../../shared/top-modal.js';
import { observeIds } from '../../shared/trigger-observer.js';
import rawStyles from './sticky-bar.shadow.css?inline';

const styles = unsafeCSS(rawStyles);

export type StickyBarPlacement = 'bottom' | 'top';

/**
 * @summary Keeps content in view while the page scrolls, such as the buy button of a product page.
 * @customElement l-sticky-bar
 *
 * Uses the native `popover="manual"` attribute, so the bar paints in the
 * document's top layer. Pass `for="<id>"` to track an element; the bar
 * reveals when that element leaves the viewport (e.g. an Add-to-cart
 * button on a mobile product page). Omit `for` for a bar that stays
 * visible permanently (cookie banners, promo notices, environment
 * indicators).
 *
 * @slot - Bar content. Owns its own background, padding, and typography.
 *
 * @cssproperty [--show-duration=200ms] - Reveal animation duration.
 * @cssproperty [--hide-duration=200ms] - Dismiss animation duration.
 * @cssproperty [--offset=0px] - Distance from the active edge: a length with its unit. Use it to clear a sticky header with `placement="top"`; an element hidden by that header then counts as out of view.
 *
 * @event show - Fired before the bar reveals. Cancelable.
 * @event after-show - Fired after the reveal animation completes. Not cancelable.
 * @event hide - Fired before the bar hides by itself. Not fired when a button of the page closes it. Cancelable.
 * @event after-hide - Fired after the hide animation completes, however the bar was closed. Not cancelable.
 */
export class StickyBar extends LuxenElement {
  static override styles = [hostStyles, styles];

  /** HTML id of the element to track: the bar shows while that element is out of view, and hides while it is in view or missing from the page. Omit for a permanently visible bar. */
  @property()
  accessor for = '';

  /** HTML id of the scrolling ancestor to dock the bar in, instead of the edge of the screen. It must be in the same document or shadow root as the bar. */
  @property({ reflect: true })
  accessor root = '';

  /** Edge to dock against. */
  @property({ reflect: true })
  accessor placement: StickyBarPlacement = 'bottom';

  private _io?: IntersectionObserver;
  private _target: HTMLElement | null = null;
  private _container: HTMLElement | null = null;
  /** The page calls for the bar: nothing to track, or the target is out of view. */
  private _wanted = false;
  /** The visitor closed the bar: it stays closed until the page opens it or changes `for`. */
  private _dismissed = false;
  /** Set while the bar closes itself, to tell it from a close by the visitor. */
  private _closing = false;
  /** The modal dialog whose close the bar waits for. */
  private _modal: HTMLDialogElement | null = null;
  /** Counts the toggles, so an interrupted animation reports nothing. */
  private _run = 0;

  private _stopObservingIds?: () => void;

  override connectedCallback() {
    super.connectedCallback();
    this.popover = 'manual';
    this.addEventListener('beforetoggle', this._onBeforeToggle);
    this.addEventListener('toggle', this._onToggle);
    this.addEventListener('focusout', this._onFocusOut);
    this._stopObservingIds = observeIds(this.getRootNode(), () => this._track());
    // Moved in the page: the browser closed the popover on the way.
    if (this.hasUpdated) this._track(true);
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this.removeEventListener('beforetoggle', this._onBeforeToggle);
    this.removeEventListener('toggle', this._onToggle);
    this.removeEventListener('focusout', this._onFocusOut);
    this._stopObservingIds?.();
    this._io?.disconnect();
    this._waitFor(null);
    this._run++;
  }

  override updated(changed: PropertyValues<this>) {
    if (changed.has('for')) this._dismissed = false;
    if (changed.has('for') || changed.has('root') || changed.has('placement')) this._track(true);
  }

  private _byId(id: string): HTMLElement | null {
    if (!id) return null;
    // A detached bar's root is a plain element with no `getElementById`.
    // Not `instanceof`: the bar may sit in the document of an iframe.
    const root = this.getRootNode() as Partial<Document>;
    return root.getElementById?.(id) ?? null;
  }

  /** Finds the target and the container again, and observes them if they changed. */
  private _track(force = false) {
    if (!this.isConnected || !this.hasUpdated) return;
    const target = this._byId(this.for);
    const container = this._byId(this.root);
    if (!force && target === this._target && container === this._container) return;

    // An open popover keeps the container it was shown with.
    if (container !== this._container && this.matches(':popover-open')) this._close();
    this._target = target;
    this._container = container;
    this._io?.disconnect();

    if (!target) {
      this._wanted = !this.for;
      this._sync();
      return;
    }

    // Under a sticky header, the target is as good as gone. `scroll-margin-top`
    // carries `--offset`: the browser gives it back in pixels.
    const covered =
      this.placement === 'top' ? parseFloat(getComputedStyle(this).scrollMarginTop) || 0 : 0;
    const view = this.ownerDocument.defaultView ?? window;
    this._io = new view.IntersectionObserver(
      (entries) => {
        this._wanted = !entries[entries.length - 1].isIntersecting;
        this._sync();
      },
      // Without a root, a bar in an iframe would watch the screen of the page around it.
      { root: container ?? this.ownerDocument, rootMargin: `${-covered}px 0px 0px 0px` },
    );
    this._io.observe(target);
  }

  /** Shows or hides the bar, as the page calls for it. */
  private _sync() {
    this._waitFor(null);
    const open = this.matches(':popover-open');

    if (this._wanted && !open && !this._dismissed) {
      // Shown now, the bar would cover the dialog without being usable.
      const modal = modalOver(this);
      if (modal) this._waitFor(modal);
      else if (this.dispatchEvent(new ShowEvent())) this._show();
    } else if (!this._wanted && open && !this._hasKeyboardFocus()) {
      if (this.dispatchEvent(new HideEvent())) this._close();
    }
  }

  private _show() {
    const container = this._container;
    if (!container) {
      this.showPopover();
      return;
    }
    // CSS anchors reach the outside of the container: step over its border and scrollbar.
    const { clientLeft, clientTop, clientWidth, clientHeight, offsetWidth, offsetHeight } =
      container;
    this.style.setProperty('--_inset-left', `${clientLeft}px`);
    this.style.setProperty('--_inset-top', `${clientTop}px`);
    this.style.setProperty('--_inset-bottom', `${offsetHeight - clientHeight - clientTop}px`);
    this.style.setProperty('--_inset-width', `${offsetWidth - clientWidth}px`);
    // The source of a popover is what its CSS anchors point at.
    this.showPopover({ source: container });
  }

  private _close() {
    this._closing = true;
    this.hidePopover();
    this._closing = false;
  }

  private _waitFor(modal: HTMLDialogElement | null) {
    this._modal?.removeEventListener('close', this._onModalClose);
    this._modal = modal;
    modal?.addEventListener('close', this._onModalClose);
  }

  private _onModalClose = () => this._sync();

  /** Closing now would drop the focus of someone who sees it: keyboard, or a text field. */
  private _hasKeyboardFocus(): boolean {
    if (!this.matches(':focus-within')) return false;
    let active = this.ownerDocument.activeElement;
    while (active?.shadowRoot?.activeElement) active = active.shadowRoot.activeElement;
    return !!active?.matches(':focus-visible');
  }

  private _onFocusOut = (e: FocusEvent) => {
    if (this.contains(e.relatedTarget as Node | null)) return;
    // The focus has not landed yet.
    setTimeout(() => {
      if (this.isConnected && !this._wanted) this._sync();
    });
  };

  private _onBeforeToggle = (e: Event) => {
    this._run++;
    this._dismissed = (e as ToggleEvent).newState === 'closed' && !this._closing;
  };

  private _onToggle = async (e: Event) => {
    const opened = (e as ToggleEvent).newState === 'open';
    const run = this._run;
    await Promise.all(this.getAnimations().map((a) => a.finished.catch(() => {})));
    if (run === this._run) this.dispatchEvent(opened ? new AfterShowEvent() : new AfterHideEvent());
  };

  override render() {
    return html`<slot></slot>`;
  }
}
