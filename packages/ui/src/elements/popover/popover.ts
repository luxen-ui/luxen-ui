import { html, nothing, unsafeCSS, type PropertyValues } from 'lit';
import { LuxenElement } from '../../shared/luxen-element.js';
import { property } from 'lit/decorators.js';
import type { Placement } from '../../shared/placement.js';
import { PopoverController } from '../../shared/controllers/popover.js';
import { observeIds } from '../../shared/trigger-observer.js';
import { focusInPlace } from '../../shared/move-animation.js';
import { ShowEvent } from '../../events/show.js';
import { AfterShowEvent } from '../../events/after-show.js';
import { HideEvent } from '../../events/hide.js';
import { AfterHideEvent } from '../../events/after-hide.js';
import { tagName } from '../../registry.js';
import hostStyles from '../../shared/styles/host.styles.js';
import rawStyles from './popover.shadow.css?inline';

const styles = unsafeCSS(rawStyles);

export type { Placement };

/** The open popovers that close themselves (see `_native`): opening one closes the others. */
const selfDismissed = new Set<Popover>();

/** What can carry `aria-expanded`: a `manual` popover may be anchored to anything. */
const CONTROL =
  'button, summary, a[href], [role="button"], [role="link"], [role="combobox"], [role="tab"], [role="menuitem"]';

/** An open overlay inside the panel. A tooltip is not one: it goes with the pointer. */
const OPEN_OVERLAY = ':is(:popover-open:not([role="tooltip"]), :modal)';

/** Whether `root` holds an open overlay, in the shadow roots inside it too, however deep. */
function holdsOpenOverlay(root: Element | ShadowRoot): boolean {
  return [...root.querySelectorAll('*')].some(
    (el) => el.matches(OPEN_OVERLAY) || (el.shadowRoot !== null && holdsOpenOverlay(el.shadowRoot)),
  );
}

/** `from` and what is around it, out of shadow roots and slots. */
function* around(from: Element | null): Generator<Node> {
  let node: Node | null = from;
  while (node) {
    yield node;
    if (node instanceof ShadowRoot) node = node.host;
    else node = (node as Element).assignedSlot ?? node.parentNode;
  }
}

/** Whether `node` is inside `container`, as displayed. */
function isWithin(node: Element | null, container: EventTarget | null): boolean {
  for (const ancestor of around(node)) if (ancestor === container) return true;
  return false;
}

/** The modal `<dialog>` that holds `from`. */
function modalAround(from: Element | null): HTMLDialogElement | null {
  for (const node of around(from)) {
    if (node instanceof HTMLDialogElement && node.matches(':modal')) return node;
  }
  return null;
}

/** The focused element, looking into open shadow roots. */
function deepActiveElement(): Element | null {
  let el = document.activeElement;
  while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement;
  return el;
}

/**
 * @summary Shows extra content or controls next to the element that opens it.
 * @customElement l-popover
 *
 * @slot - Popover content.
 *
 * @csspart panel - The popover container.
 * @csspart arrow - The directional arrow element.
 *
 * @cssproperty --background-color - Background color. Default `var(--l-color-bg-surface-overlay)`.
 * @cssproperty --text-color - Text color. Default `var(--l-color-text-primary)`.
 * @cssproperty --border-radius - Border radius. Default `var(--l-popover-border-radius)` (6px).
 * @cssproperty --max-width - Maximum width. Default `320px`; the panel never gets wider than the viewport.
 * @cssproperty --shadow - Box shadow. Default `var(--l-popover-shadow)`.
 * @cssproperty --arrow-size - Arrow size. Default `8px`.
 * @cssproperty --show-duration - Show animation duration. Default `150ms`.
 * @cssproperty --hide-duration - Hide animation duration. Default `100ms`.
 *
 * @event show - Fired before the popover opens. Cancelable.
 * @event after-show - Fired after the open animation completes. Not cancelable.
 * @event hide - Fired before the popover closes, whatever closes it: `Escape` and a click outside included. Cancelable.
 * @event after-hide - Fired after the close animation completes. Not cancelable.
 */
export class Popover extends LuxenElement {
  static override styles = [hostStyles, styles];

  private _floating = new PopoverController(this, {
    getTriggerElement: () => this._trigger,
    getFloatingElement: () => this._panel,
    getArrowElement: () => this._arrowEl,
    onPlacementChange: (p) => {
      this.dataset.placement = p;
    },
  });

  /** The HTML id of the element triggering the popover. */
  @property()
  accessor for = '';

  /** The preferred placement of the popover. */
  @property()
  accessor placement: Placement = 'bottom';

  /** The distance in pixels from the target element. */
  @property({ type: Number })
  accessor distance = 8;

  /** Whether or not the popover is visible. */
  @property({ type: Boolean, reflect: true })
  accessor open = false;

  /** Hide the directional arrow. */
  @property({ type: Boolean, reflect: true, attribute: 'without-arrow' })
  accessor withoutArrow = false;

  /** Stretch the popover to the viewport width. Useful for mega menus. */
  @property({ type: Boolean, reflect: true, attribute: 'full-width' })
  accessor fullWidth = false;

  /**
   * What opens the popover, as a space-separated list: `click`, `hover` (a tap
   * on a touch screen), `focus`, or `manual` when only the page opens it, with
   * `show()` or `open`. A click outside and `Escape` close it in every mode.
   */
  @property()
  accessor trigger = 'click';

  private _hasTrigger(type: string) {
    return this.trigger.split(/\s+/).includes(type);
  }

  /**
   * Whether the panel is a native `auto` popover, which the browser dismisses.
   * Not with `hover` or `focus`: the browser takes a press on the trigger for a
   * press outside, and closes the panel that this very press, or the hover
   * before it, has just opened. The element then dismisses the panel itself.
   */
  private get _native() {
    return !this._hasTrigger('hover') && !this._hasTrigger('focus');
  }

  private get _trigger(): HTMLElement | null {
    if (!this.for) return null;
    // A detached popover's root is a plain element with no getElementById —
    // async open/close work may land after removal.
    const root = this.getRootNode();
    return root instanceof Document || root instanceof ShadowRoot
      ? root.getElementById(this.for)
      : null;
  }

  private get _panel(): HTMLElement {
    return this.shadowRoot!.querySelector('[popover]')!;
  }

  private get _arrowEl(): HTMLElement | null {
    return this.withoutArrow ? null : this.shadowRoot!.querySelector('i');
  }

  /** `open` as last acted on. The two differ while an open or a close is due. */
  private _shown = false;
  /** What opened the panel. A click on the trigger of a panel opened by hover or focus keeps it open. */
  private _openedBy: 'click' | 'hover' | 'focus' | null = null;

  /**
   * Turns the content into a scroller only while it is taller than the panel
   * (capped at the room left in the viewport). A scroller clips what overflows
   * it, and a resting one would cut the focus ring or the shadow of content
   * that sits against the panel's edge.
   */
  private _syncScroller = () => {
    const slot = this.shadowRoot?.querySelector('slot');
    if (!slot) return;
    this._panel.toggleAttribute('data-scrolls', slot.scrollHeight > slot.clientHeight + 1);
  };

  private _overflowObserver = new ResizeObserver(this._syncScroller);

  private _unobserveIds?: () => void;

  override connectedCallback() {
    super.connectedCallback();
    this.addEventListener('focusout', this._onPanelFocusOut);
    void this.updateComplete.then(() => {
      const slot = this.shadowRoot?.querySelector('slot');
      if (this.isConnected && slot) this._overflowObserver.observe(slot);
    });
    // The trigger may be parsed after us, or rendered again under the same id.
    this._unobserveIds = observeIds(this.getRootNode(), this._syncTrigger);
    this._syncTrigger();
    if (this.hasUpdated) this.requestUpdate();
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this.removeEventListener('focusout', this._onPanelFocusOut);
    this._overflowObserver.disconnect();
    this._unobserveIds?.();
    // The browser hides the panel of an element that leaves the page, without
    // an event: put back elsewhere, it starts closed.
    this._settleClosed();
    this._shown = false;
    this.open = false;
    // Dropped, not set to "false": with the panel gone the trigger expands nothing.
    this._expandedOn?.removeAttribute('aria-expanded');
    this._expandedOn = null;
    this._wired = null;
  }

  override updated(changed: PropertyValues<this>) {
    if (changed.has('for')) this._syncTrigger();
    if (changed.has('trigger')) this._syncExpanded();
    if (this.open !== this._shown) {
      if (this.open) void this._show();
      else void this._hide();
    } else if (
      this.open &&
      (changed.has('placement') ||
        changed.has('distance') ||
        changed.has('fullWidth') ||
        changed.has('withoutArrow'))
    ) {
      void this._repositionToTrigger();
    }
  }

  /** Opens the panel. Same as setting `open`. */
  show() {
    if (!this.open) this.open = true;
  }

  /** Closes the panel. Same as removing `open`. */
  hide() {
    if (this.open) this.open = false;
  }

  /** Opens the panel when it is closed, closes it when it is open. */
  toggle() {
    this.open = !this.open;
  }

  /**
   * Recompute the position against the current trigger. Use it when you move
   * the anchor yourself and the panel has to follow. No-op when closed; hides
   * if the anchor is gone.
   */
  async reposition() {
    if (!this.open) return;
    await this._repositionToTrigger();
  }

  /** Move the open panel onto whatever `for` names now: a move, with no animation. */
  private async _repositionToTrigger() {
    this._floating.cleanupSafePolygon();
    const openFor = this.for;
    const result = await this._floating.reposition(
      this._positionOptions(),
      () => this._shown && this.for === openFor,
    );
    // Closed or retargeted again while `computePosition` was in flight.
    if (result === 'stale') return;
    // The id resolves to nothing: a panel left floating over unrelated content
    // is worse than none.
    if (result === 'no-anchor') {
      this.hide();
      return;
    }
    this._syncExpanded();
  }

  private _positionOptions() {
    return {
      placement: this.placement,
      distance: this.distance,
      fullWidth: this.fullWidth,
      fitViewport: true,
      edgeGap: this.fullWidth ? 0 : 8,
    };
  }

  private async _show() {
    // Opened while out of the page: `connectedCallback` asks for this again.
    if (!this.isConnected) return;
    if (!this.dispatchEvent(new ShowEvent())) {
      // Outside the current update, which must not schedule another.
      queueMicrotask(() => {
        this.open = false;
        this._openedBy = null;
      });
      return;
    }
    const panel = this._panel;
    this._shown = true;
    panel.showPopover();
    if (!this._native) this._startSelfDismiss();
    this.ownerDocument.addEventListener('focusin', this._followModal, true);
    await this._floating.updatePosition(this._positionOptions());
    if (!this._shown) return;
    this._floating.startPositioning(this._positionOptions());
    if (this._openedBy === 'click') {
      await this._focusAutofocus();
      if (!this._shown) return;
    }
    await this._floating.animateShow(panel);
    this._syncExpanded();
    if ((await this._animationsEnd(panel)) && this._shown) {
      this.dispatchEvent(new AfterShowEvent());
    }
  }

  private async _hide() {
    const panel = this._panel;
    if (!this.dispatchEvent(new HideEvent())) {
      // The press on the trigger that asked for this also made the browser
      // hide a native panel.
      this._reopenNative(panel);
      queueMicrotask(() => {
        this.open = true;
      });
      return;
    }
    this._shown = false;
    this._settleClosed();
    this._syncExpanded();
    if (!(await this._floating.animateHide(panel)) || this._shown) return;
    if (panel.matches(':popover-open')) panel.hidePopover();
    this.dispatchEvent(new AfterHideEvent());
  }

  /** Resolves once the panel's animations end; `false` when one was cancelled by a close. */
  private _animationsEnd(panel: HTMLElement): Promise<boolean> {
    return Promise.all(panel.getAnimations().map((a) => a.finished)).then(
      () => true,
      () => false,
    );
  }

  /** Undo what an open panel set up. */
  private _settleClosed() {
    this._floating.stopPositioning();
    this._floating.cleanupSafePolygon();
    this._stopSelfDismiss();
    this.ownerDocument.removeEventListener('focusin', this._followModal, true);
    this._openedBy = null;
    this._focusToRestore = null;
  }

  /**
   * Focus the `[autofocus]` control of a panel opened by a click. The browser
   * does so for the content of a native popover, but does not look into slots.
   * Call it before the show animation, which scales what a scroll measures.
   */
  private async _focusAutofocus() {
    const own = [...this.querySelectorAll<HTMLElement>('[autofocus]')].find(
      (el) => el.closest(tagName('popover')) === this,
    );
    if (!own) return;
    // `startPositioning` measures the panel again without its height cap, which
    // drops its scroll position: focus once that is done.
    await this._floating.updatePosition(this._positionOptions());
    if (!this._shown) return;
    // The observer runs a frame later: until then, the focus would scroll nothing.
    this._syncScroller();
    focusInPlace(own);
  }

  // --- Dismissal of a panel the browser does not dismiss ---

  private _startSelfDismiss() {
    for (const other of selfDismissed) {
      if (other !== this && !isWithin(this, other)) other.hide();
    }
    selfDismissed.add(this);
    const doc = this.ownerDocument;
    doc.addEventListener('pointerdown', this._onDocumentPress, true);
    doc.addEventListener('pointerup', this._onDocumentPress, true);
    doc.addEventListener('keydown', this._onDocumentKeyDown, true);
  }

  private _stopSelfDismiss() {
    selfDismissed.delete(this);
    this._pointerAway = false;
    const doc = this.ownerDocument;
    doc.removeEventListener('pointerdown', this._onDocumentPress, true);
    doc.removeEventListener('pointerup', this._onDocumentPress, true);
    doc.removeEventListener('keydown', this._onDocumentKeyDown, true);
    doc.removeEventListener('pointermove', this._onHeldMove, true);
  }

  private _isOutside(e: Event) {
    const path = e.composedPath();
    const trigger = this._trigger;
    return !path.includes(this) && !(trigger && path.includes(trigger));
  }

  private _pressedOutside = false;

  /** Closes on release, like the browser: a finger that scrolls the page (no `pointerup`) closes nothing. */
  private _onDocumentPress = (e: Event) => {
    const outside = this._isOutside(e);
    if (e.type === 'pointerup' && outside && this._pressedOutside) this.hide();
    this._pressedOutside = e.type === 'pointerdown' && outside;
  };

  private _onDocumentKeyDown = (e: KeyboardEvent) => {
    // An overlay open inside the panel closes first.
    if (e.key !== 'Escape' || e.isComposing || !this.open || this._hasOpenOverlay()) return;
    e.preventDefault();
    e.stopPropagation();
    this.hide();
  };

  // --- Trigger event handlers ---

  private _openBy(source: 'click' | 'hover' | 'focus') {
    if (this.open) return;
    this._openedBy = source;
    this.show();
  }

  private _onPointerEnter = (e: PointerEvent) => {
    // A finger does not hover: its tap is handled by `_onClick`.
    if (!this._hasTrigger('hover') || e.pointerType === 'touch') return;
    this._floating.cleanupSafePolygon();
    this._stopHolding();
    this._openBy('hover');
  };

  private _onPointerLeave = (e: PointerEvent) => {
    if (!this._hasTrigger('hover') || !this.open || e.pointerType === 'touch') return;
    if (this._openedBy === 'click') return;
    this._floating.handlePointerLeave(e, this._onHoverEnd);
  };

  /**
   * The pointer left the trigger and the panel. The panel stays while it is in
   * use: focus is inside (someone is typing), or it holds an open overlay the
   * pointer is on its way to.
   */
  private _onHoverEnd = () => {
    if (!this._isInUse()) {
      this.hide();
      return;
    }
    this._pointerAway = true;
    this.ownerDocument.addEventListener('pointermove', this._onHeldMove, true);
  };

  /** The pointer is off a panel kept open by `_onHoverEnd`. */
  private _pointerAway = false;

  private _onHeldMove = (e: Event) => {
    this._pointerAway = this._isOutside(e);
    if (this._pointerAway && !this._isInUse()) this.hide();
  };

  private _stopHolding() {
    this._pointerAway = false;
    this.ownerDocument.removeEventListener('pointermove', this._onHeldMove, true);
  }

  private _isInUse() {
    return this._hasFocusInside() || this._hasOpenOverlay();
  }

  private _hasOpenOverlay() {
    return holdsOpenOverlay(this);
  }

  private _hasFocusInside() {
    // The active element of our own tree, not `:focus-within`: the pseudo-class
    // stops matching once the page itself has lost focus.
    const root = this.getRootNode();
    return (
      (root instanceof Document || root instanceof ShadowRoot) && this._isInside(root.activeElement)
    );
  }

  private _onFocusIn = () => {
    if (this._hasTrigger('focus') && !this._returningFocus) this._openBy('focus');
  };

  private _onFocusOut = (e: FocusEvent) => {
    if (!this._hasTrigger('focus')) return;
    // Focus going into the panel keeps it open: closing here would hide the
    // very control that is taking focus.
    if (this._isInside(e.relatedTarget)) return;
    this.hide();
  };

  private _onPanelFocusOut = (e: FocusEvent) => {
    if (!this.open) return;
    const next = e.relatedTarget;
    // No next element (a click on empty space, the window losing focus): the
    // press outside decides.
    if (!(next instanceof Node)) return;
    if (this._isInside(next) || this._trigger?.contains(next)) return;
    // Opened by focus: closes once focus has left both it and its trigger. Kept
    // open for its focus while the pointer was away: nothing keeps it any more.
    if (this._hasTrigger('focus') || this._pointerAway) this.hide();
  };

  private _isInside(target: EventTarget | null) {
    return target instanceof Node && this.contains(target);
  }

  // --- Focus return ---

  /** Focus is on its way back to the trigger: not a reason to open again. */
  private _returningFocus = false;

  private _focusTrigger() {
    this._returningFocus = true;
    this._trigger?.focus();
    this._returningFocus = false;
  }

  /**
   * Send focus back to the trigger when the panel closes with focus inside it
   * (Escape, `hide()`). The browser only does so for content inside the native
   * popover, and slotted content is not: left alone, focus falls to `<body>`.
   * `beforetoggle` runs while the content is still rendered, so focus never
   * transits through the page.
   */
  private _onBeforeToggle = (e: Event) => {
    if ((e as ToggleEvent).newState !== 'closed') return;
    if (!this._hasFocusInside()) return;
    // Still shown for us: the browser closes the panel, and `hide` comes next.
    if (this._shown) this._focusToRestore = deepActiveElement();
    this._focusTrigger();
  };

  /** What had focus in a panel the browser closed, until `hide` is accepted or cancelled. */
  private _focusToRestore: Element | null = null;

  /** `hide` was cancelled after the browser hid the panel: put it back as it was. */
  private _reopenNative(panel: HTMLElement) {
    if (panel.isConnected && !panel.matches(':popover-open')) panel.showPopover();
    const target = this._focusToRestore;
    this._focusToRestore = null;
    if (target instanceof HTMLElement) target.focus({ preventScroll: true });
  }

  /**
   * A control of the panel opened a modal dialog elsewhere in the page: close,
   * which not every browser does for a native panel. The browser will give
   * focus back to that control, hidden by then with the panel, and lose it:
   * send it to the trigger instead. Not read from the focus of the panel:
   * Safari does not focus a button on click.
   */
  private _followModal = () => {
    const modal = modalAround(deepActiveElement());
    // One inside the panel needs it open: hidden, it would still block the page.
    if (!modal || modal === modalAround(this) || isWithin(modal, this)) return;
    this.hide();
    modal.addEventListener('close', this._onModalClose, { once: true });
  };

  private _onModalClose = (e: Event) => {
    if (!this.isConnected || this.open) return;
    const active = deepActiveElement();
    // With nowhere to go, focus is on the page, on the hidden control or still
    // in the closed dialog. Anywhere else, the page has moved it.
    const lost =
      !active ||
      active === document.body ||
      this._hasFocusInside() ||
      isWithin(active, e.currentTarget);
    if (lost) this._focusTrigger();
  };

  private _pressType = '';

  private _onPointerDown = (e: PointerEvent) => {
    this._pressType = e.pointerType;
  };

  private _onClick = (e: MouseEvent) => {
    // `detail` is 0 for the click of Enter or Space.
    const tapped = e.detail > 0 && this._pressType === 'touch';
    if (!this._hasTrigger('click') && !(tapped && this._hasTrigger('hover'))) return;
    if (this.open && (this._openedBy === 'hover' || this._openedBy === 'focus')) {
      this._openedBy = 'click';
    } else if (this.open) {
      this.hide();
    } else {
      this._openBy('click');
    }
  };

  private _onKeyDown = (e: KeyboardEvent) => {
    if (this.open && e.key === 'Escape') {
      // The press is spent here: under reduced motion the panel is gone before
      // the browser looks for something to close, and a dialog around the
      // trigger would go with it.
      e.preventDefault();
      e.stopPropagation();
      this.hide();
    }
  };

  /** The browser closed a native panel: Escape, a press outside, another popover. */
  private _onToggle = (e: Event) => {
    if ((e as ToggleEvent).newState !== 'closed') return;
    const panel = this._panel;
    this._followModal();
    // Our own close clears `_shown` first; reopened since, there is nothing to do.
    if (!this._shown || panel.matches(':popover-open')) return;
    if (!this.dispatchEvent(new HideEvent())) {
      this._reopenNative(panel);
      return;
    }
    this._shown = false;
    this.open = false;
    this._settleClosed();
    this._syncExpanded();
    this.dispatchEvent(new AfterHideEvent());
  };

  // --- Trigger ---

  /** The element our listeners are on. */
  private _wired: HTMLElement | null = null;

  /** Follow the element `for` names: listeners, ARIA state, and the open panel. */
  private _syncTrigger = () => {
    const next = this._trigger;
    if (next === this._wired) return;
    this._floating.removeTriggerListeners();
    this._wired?.removeEventListener('pointerdown', this._onPointerDown);
    this._wired = next;
    if (next) {
      this._floating.addTriggerListeners({
        onPointerEnter: this._onPointerEnter,
        onPointerLeave: this._onPointerLeave,
        onFocusIn: this._onFocusIn,
        onFocusOut: this._onFocusOut,
        onClick: this._onClick,
        onKeyDown: this._onKeyDown,
      });
      next.addEventListener('pointerdown', this._onPointerDown);
    }
    this._syncExpanded();
    if (this._shown) void this._repositionToTrigger();
  };

  /** The element we wrote `aria-expanded` on. */
  private _expandedOn: HTMLElement | null = null;

  /**
   * Write the open state on the trigger, and take it back from the element that
   * no longer is one. No `aria-controls`: the panel's id would live in this
   * element's shadow root, out of reach of an IDREF of the page.
   *
   * With `manual`, `for` may name a plain anchor: only a control gets the
   * state, and only once the panel has opened.
   */
  private _syncExpanded() {
    const trigger = this._trigger;
    const manual = this._hasTrigger('manual');
    const applies =
      trigger &&
      (!manual || (trigger.matches(CONTROL) && (this._shown || this._expandedOn === trigger)));
    const next = applies ? trigger : null;
    if (this._expandedOn !== next) this._expandedOn?.removeAttribute('aria-expanded');
    // Closed, and already told by the author: theirs to keep.
    const authored = next && next !== this._expandedOn && next.hasAttribute('aria-expanded');
    if (authored && !this._shown) {
      this._expandedOn = null;
      return;
    }
    this._expandedOn = next;
    next?.setAttribute('aria-expanded', String(this._shown));
  }

  override render() {
    return html`
      <div
        popover=${this._native ? 'auto' : 'manual'}
        part="panel"
        @beforetoggle=${this._onBeforeToggle}
        @toggle=${this._onToggle}
      >
        ${
          this.withoutArrow
            ? nothing
            : html`
                <i
                  part="arrow"
                  role="presentation"
                ></i>
              `
        }
        <slot></slot>
      </div>
    `;
  }
}
