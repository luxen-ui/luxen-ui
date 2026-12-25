import { html, nothing, unsafeCSS, type PropertyValues } from 'lit';
import { LuxenElement } from '../../shared/luxen-element.js';
import { property } from 'lit/decorators.js';
import type { Placement } from '../../shared/placement.js';
import { AnchorController } from '../../shared/controllers/anchor.js';
import { uniqueId } from '../../registry.js';
import hostStyles from '../../shared/styles/host.styles.js';
import rawStyles from './tooltip.shadow.css?inline';

const styles = unsafeCSS(rawStyles);

export type { Placement };

/**
 * Module-level registry of connected tooltips. A tooltip behaves like a label,
 * not a dialog: at most one pointer/focus/click-triggered tooltip is visible at
 * a time. Without this, on a dense grid of small triggers the safe polygon of
 * the previous tooltip overlaps the neighbouring triggers and two (or more)
 * tooltips end up visible during a horizontal sweep. `trigger="manual"`
 * tooltips opt out: they never claim the active slot and are never evicted, so
 * programmatic multi-tooltip scenarios (annotations, coach marks) keep working.
 */
const tooltipInstances = new Set<Tooltip>();
let activeTooltip: Tooltip | null = null;

/** How long a finger rests on the trigger before its tooltip shows, in ms. */
const LONG_PRESS_MS = 500;

/** Time left to reach a bubble that moved while the pointer was on its way, in ms. */
const MOVED_GRACE_MS = 200;

/**
 * Once the user has waited for one tooltip, the next ones show without their
 * `show-delay`, as along a toolbar. This is how long that lasts after the last
 * one hides, in ms: the time to cross the space between two buttons.
 */
const SKIP_DELAY_MS = 300;

/** When the pointer last left a tooltip that had waited, `performance.now()`. */
let waitedUntil = Number.NEGATIVE_INFINITY;

/** The controls whose own click a bubble lets through. */
const CONTROLS = 'a[href], button, input, select, textarea, label, summary';

/**
 * The open popover or modal dialog `node` is drawn in, through the slots of
 * shadow roots: the panel of an `l-dropdown` is in its shadow root, its items
 * are not.
 */
function openOverlayOf(node: Node | null): Element | null {
  for (let current = node; current;) {
    if (current instanceof Element && current.matches(':popover-open, :modal')) return current;
    current =
      (current instanceof Element ? current.assignedSlot : null) ??
      current.parentNode ??
      (current instanceof ShadowRoot ? current.host : null);
  }
  return null;
}

/**
 * The trigger events, heard once per document or shadow root rather than on
 * each trigger: a trigger added late, or replaced by a new element with the
 * same id (a framework re-render), needs no wiring. Captured, because
 * `pointerenter` and `pointerleave` do not bubble.
 */
const TRIGGER_EVENTS = [
  'pointerenter',
  'pointerleave',
  'pointerdown',
  'focusin',
  'focusout',
  'click',
] as const;

const tooltipsByRoot = new Map<Node, Set<Tooltip>>();

function onTriggerEvent(this: Node, e: Event) {
  const tooltips = tooltipsByRoot.get(this);
  if (!tooltips) return;
  // Enter and leave are sent to each element on their own; the others go to
  // the innermost one, and the trigger may be any of its ancestors.
  const direct = e.type === 'pointerenter' || e.type === 'pointerleave';
  const path = direct && e.target ? [e.target] : e.composedPath();
  const ids = new Set(path.map((node) => (node instanceof Element ? node.id : '')));
  ids.delete('');
  if (!ids.size) return;
  // A press on a bubble is not one on the trigger the tooltip is written in.
  if ((e.type === 'click' || e.type === 'pointerdown') && path.some((n) => n instanceof Tooltip)) {
    return;
  }
  for (const tooltip of tooltips) {
    if (ids.has(tooltip.for)) tooltip.handleTriggerEvent(e, path);
  }
}

function listenForTriggers(root: Node, tooltip: Tooltip) {
  let tooltips = tooltipsByRoot.get(root);
  if (!tooltips) {
    tooltips = new Set();
    tooltipsByRoot.set(root, tooltips);
    for (const type of TRIGGER_EVENTS) root.addEventListener(type, onTriggerEvent, true);
  }
  tooltips.add(tooltip);
}

function stopListeningForTriggers(root: Node, tooltip: Tooltip) {
  const tooltips = tooltipsByRoot.get(root);
  tooltips?.delete(tooltip);
  if (tooltips?.size !== 0) return;
  tooltipsByRoot.delete(root);
  for (const type of TRIGGER_EVENTS) root.removeEventListener(type, onTriggerEvent, true);
}

/**
 * @summary Shows a short text about an element, such as an icon-only button, when the user hovers or focuses it.
 * @customElement l-tooltip
 *
 * @slot - Tooltip content (text or rich HTML).
 *
 * @csspart body - The tooltip popover container.
 * @csspart arrow - The directional arrow, drawn next to the body. Style it with `--arrow-size`, `--background-color` and `--border-color`.
 *
 * @cssproperty --background-color - Background color for this tooltip instance. Defaults to the global `--l-tooltip-background-color` token (a neutral inverse surface, dark in light mode / light in dark mode) — override that token to re-skin every tooltip at once.
 * @cssproperty --text-color - Text color. If unset, auto-derived from `--background-color` luminance.
 * @cssproperty --border-color - Color of a 1px border around the bubble and its arrow. Defaults to the global `--l-tooltip-border-color` token, transparent: no border shows.
 * @cssproperty --border-radius - Border radius of the squircle corners. Default `8px`, or `4px` in a browser without `corner-shape`.
 * @cssproperty --max-width - Maximum width. Default `11.25rem` (180px), so it grows with the text size.
 * @cssproperty --arrow-size - Arrow size. Default `6px`.
 * @cssproperty --show-duration - Show animation duration. Default `150ms`.
 * @cssproperty --hide-duration - Hide animation duration. Default `100ms`.
 */
export class Tooltip extends LuxenElement {
  static override styles = [hostStyles, styles];

  // Fallback id for the host, which is what the trigger's `aria-describedby`
  // names. The bubble itself sits in the shadow root, where an id is out of
  // reach of the trigger: an IDREF only resolves inside its own tree.
  private _tooltipId = uniqueId('tooltip');

  private _floating = new AnchorController(this, {
    getTriggerElement: () => this._trigger,
    getFloatingElement: () => this._popover,
    getArrowElement: () => this._arrowEl,
    getStandInElement: () => this.shadowRoot!.querySelector('.anchor'),
  });

  /** The HTML id of the element triggering the tooltip. */
  @property({ reflect: true })
  accessor for = '';

  /** The preferred placement of the tooltip. */
  @property()
  accessor placement: Placement = 'top';

  /** The distance in pixels from the target element. */
  @property({ type: Number })
  accessor distance = 8;

  /**
   * Milliseconds before the tooltip shows, once the pointer is on the trigger.
   * Applies to `hover` only — focus shows immediately, and a finger always needs
   * a long press. A click or `Escape` cancels the wait. After one tooltip has
   * waited, the next one with a `show-delay` shows at once, up to 300 ms after
   * the first hides.
   */
  @property({ type: Number, attribute: 'show-delay' })
  accessor showDelay = 0;

  /**
   * Milliseconds the tooltip stays at least, once the pointer has left the
   * trigger. Bridges a brief exit-and-return without flicker. Applies to
   * `hover` only.
   */
  @property({ type: Number, attribute: 'hide-delay' })
  accessor hideDelay = 0;

  private _showTimer?: ReturnType<typeof setTimeout>;
  private _hideTimer?: ReturnType<typeof setTimeout>;

  /** Whether or not the tooltip is visible. */
  @property({ type: Boolean, reflect: true })
  accessor open = false;

  /** Hide the directional arrow. */
  @property({ type: Boolean, reflect: true, attribute: 'without-arrow' })
  accessor withoutArrow = false;

  /** Space-separated list of trigger modes: `hover`, `focus`, `click`, `manual`. */
  @property()
  accessor trigger = 'hover focus';

  private _hasTrigger(type: string) {
    return this.trigger.split(' ').includes(type);
  }

  private get _trigger(): HTMLElement | null {
    return this._triggerFor(this.for);
  }

  private _triggerFor(id: string): HTMLElement | null {
    if (!id) return null;
    // A detached tooltip's root is a plain element with no getElementById —
    // async open/close work (e.g. an eviction) may land after removal.
    const root = this.getRootNode();
    return root instanceof Document || root instanceof ShadowRoot ? root.getElementById(id) : null;
  }

  private get _popover(): HTMLElement {
    return this.shadowRoot!.querySelector('[role=tooltip]')!;
  }

  private get _arrowEl(): HTMLElement | null {
    return this.withoutArrow ? null : this.shadowRoot!.querySelector('i');
  }

  /** What shows and hides together: the bubble and its arrow. */
  private _parts(): HTMLElement[] {
    return this._arrowEl ? [this._popover, this._arrowEl] : [this._popover];
  }

  /** The document or shadow root whose events we hear, kept for the disconnect. */
  private _root?: Node;

  override connectedCallback() {
    super.connectedCallback();
    tooltipInstances.add(this);
    this._claimId();
    this._root = this.getRootNode();
    listenForTriggers(this._root, this);
  }

  /** True while the host's `id` is the generated one, so an authored id is never touched. */
  private _ownsId = false;

  /**
   * Give the host an id for the trigger's `aria-describedby` to name. A copy of
   * a tooltip made with `cloneNode` arrives with the original's generated id:
   * it takes a fresh one, or both triggers would name the first tooltip.
   */
  private _claimId() {
    // A generated id that is not ours came from the tooltip this one was copied from.
    const copied =
      this.id !== this._tooltipId &&
      this.id.startsWith(this._tooltipId.slice(0, this._tooltipId.lastIndexOf(':') + 1));
    if (this.id && !copied) return;
    this.id = this._tooltipId;
    this._ownsId = true;
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    tooltipInstances.delete(this);
    if (activeTooltip === this) activeTooltip = null;
    this._clearTimers();
    this._stopListeningToDocument();
    this._triggerObserver.disconnect();
    if (this._root) stopListeningForTriggers(this._root, this);
    this._root = undefined;
    // The browser closes the bubble of an element that leaves the page. Left
    // true, `open` would claim a visible tooltip once it is inserted again.
    this.open = false;
    this._releaseHolds();
    if (this._ownsId) {
      this.removeAttribute('id');
      this._ownsId = false;
    }
    // `aria-describedby` is dropped by the controller's hostDisconnected: our
    // id stops resolving once we leave the tree.
  }

  override updated(changed: PropertyValues<this>) {
    if (changed.has('for')) {
      // A queued show targets the old trigger. So does a queued hide, unless
      // the pointer is not on the new one either.
      this._cancelShow();
      if (this._trigger?.matches(':hover')) this._cancelHide();
      else this._hovered = false;
      if (!this._trigger?.matches(':focus-within')) this._focused = false;
    }
    // When `open` changes in the same update, the open path owns the
    // positioning outright.
    const moved = (['for', 'placement', 'distance', 'withoutArrow'] as const).some((name) =>
      changed.has(name),
    );
    if (moved && this.open && !changed.has('open')) this._repositionToTrigger();
    // `open` reads as changed on the first update even when it stays false. A
    // bubble that was never opened has nothing to close, and running the close
    // path there leaves a forwards-filled hide animation on it: shown later in
    // flow (a `::part()` override), it would stay at opacity 0. React to real
    // transitions only.
    const wasOpen = changed.get('open');
    if (changed.has('open') && (this.open || wasOpen !== undefined)) {
      void this._handleOpenChange();
    }
  }

  /** Cancel any pending delayed show/hide (trigger gone, `for` changed, disconnect). */
  private _clearTimers() {
    this._cancelShow();
    this._cancelHide();
  }

  /** Shows the tooltip. Same as setting `open`. */
  show() {
    if (!this.open) this.open = true;
  }

  /** Hides the tooltip. Same as removing `open`. */
  hide() {
    if (this.open) this.open = false;
  }

  /** Shows the tooltip when it is hidden, hides it when it is shown. */
  toggle() {
    this.open = !this.open;
  }

  /**
   * Place the open tooltip on its trigger again. The browser already makes it
   * follow a trigger that moves; call this in Firefox when a `transform` starts
   * to move the trigger while the tooltip is open. No-op when closed; hides if
   * the trigger is gone.
   */
  async reposition() {
    if (!this.open) return;
    this._repositionToTrigger();
  }

  /**
   * Move the open bubble onto whatever `for` names now — a move, not a
   * re-open, so it deliberately bypasses `_handleOpenChange` and its show
   * animation. Shared by the public `reposition()` and the retarget path so
   * the two cannot drift apart.
   */
  private _repositionToTrigger() {
    // The polygon was armed against the anchor's previous geometry. It was also
    // what would hide the bubble of a pointer that has left: a timer takes over,
    // unless the pointer is on the bubble, whose own `pointerleave` will do it.
    const leaving = this._tracking;
    this._stopTracking();
    this._anchor = this._trigger;
    if (leaving && !this._popover.matches(':hover') && !this._anchor?.matches(':hover')) {
      this._scheduleHide(Math.max(this.hideDelay, MOVED_GRACE_MS));
    }
    // Retargeted onto an id that resolves to nothing — a virtualised row
    // recycled between `pointerenter` and here, say. A bubble left floating
    // over unrelated content while describing no element is worse than none.
    if (!this._floating.place(this._anchorOptions())) {
      this.hide();
      return;
    }
    this._describe();
  }

  private _anchorOptions() {
    // Vue assigns `distance="8"` as a property, so it can be a string here.
    return { placement: this.placement, distance: Number(this.distance) || 0 };
  }

  /**
   * Name the tooltip in the `aria-describedby` of the control the user is on:
   * the focused one when the trigger wraps it (a `<div>` around a button,
   * `l-number-input`), the trigger itself otherwise.
   */
  private _describe() {
    const trigger = this._trigger;
    const root = this.getRootNode();
    const active =
      root instanceof Document || root instanceof ShadowRoot ? root.activeElement : null;
    const target = trigger?.contains(active) ? active : trigger;
    this._floating.addTriggerReference('aria-describedby', this.id, target);
  }

  /** The element the open bubble sits on. */
  private _anchor: HTMLElement | null = null;

  /**
   * An element that leaves the page fires no `pointerleave`: without this, the
   * bubble of a removed trigger would stay on screen.
   */
  private _triggerObserver = new MutationObserver(() => void this._checkAnchor());

  private async _checkAnchor() {
    // The page may write `for` along with the DOM change: let it settle first.
    await this.updateComplete;
    if (!this.open || this._anchor === this._trigger) return;
    // A trigger replaced under the pointer gets its own `pointerenter`, which
    // opens the tooltip again. A manual tooltip has only the page to move it.
    if (this._hasTrigger('manual')) this._repositionToTrigger();
    else this.hide();
  }

  private async _handleOpenChange() {
    const popover = this._popover;
    if (!popover) return;

    if (this.open) {
      if (!this._trigger) {
        // `open` written in the page, with the trigger parsed after us.
        await new Promise((resolve) => setTimeout(resolve));
        if (!this.open) return;
        if (!this._trigger) {
          this.hide();
          return;
        }
      }
      const manual = this._hasTrigger('manual');
      // Single-open invariant: opening a non-manual tooltip evicts the current
      // one. The evicted tooltip's hide flows back through this method, which
      // also removes its safe-polygon `pointermove` listener.
      if (!manual) {
        if (activeTooltip && activeTooltip !== this) activeTooltip.hide();
        activeTooltip = this;
        this._listenToDocument();
      }
      this._anchor = this._trigger;
      this._triggerObserver.observe(this.getRootNode(), {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['id'],
      });
      if (!this._floating.place(this._anchorOptions())) return;
      for (const part of this._parts()) void this._floating.animateShow(part);
      this._describe();
    } else {
      this._stopListeningToDocument();
      this._triggerObserver.disconnect();
      this._anchor = null;
      this._releaseHolds();
      if (activeTooltip === this) activeTooltip = null;
      this._floating.stopPositioning();
      this._stopTracking();
      this._floating.releaseTrigger(null);
      if (!popover.matches(':popover-open')) return;
      const done = await Promise.all(this._parts().map((p) => this._floating.animateHide(p)));
      // Shown again while the animation ended: the bubble is theirs now.
      if (done.every(Boolean) && !this.open) this._floating.close();
    }
  }

  // --- Trigger event handlers ---

  /**
   * What keeps the tooltip open. It hides once neither holds, so a pointer
   * passing over a focused trigger does not take its tooltip away, nor does
   * focus leaving a trigger the pointer is still on (WCAG 1.4.13).
   */
  private _hovered = false;
  private _focused = false;

  /** Shown by a long press: no hover holds it, a tap elsewhere hides it. */
  private _openedByTouch = false;

  /** The click some browsers send as the finger of a long press lifts. */
  private _ignoreClick = false;

  private _releaseHolds() {
    this._hovered = false;
    this._focused = false;
    this._openedByTouch = false;
  }

  /** True while the safe polygon decides whether the pointer has left. */
  private _tracking = false;

  private _stopTracking() {
    this._tracking = false;
    this._floating.cleanupSafePolygon();
  }

  /**
   * An event on the element `for` names, sent by the listener of our root.
   * @internal
   */
  handleTriggerEvent(e: Event, path: EventTarget[]) {
    const trigger = this._trigger;
    if (!trigger || !path.includes(trigger)) return;
    switch (e.type) {
      case 'pointerenter':
        return this._onPointerEnter(e as PointerEvent);
      case 'pointerleave':
        return this._onPointerLeave(e as PointerEvent);
      case 'pointerdown':
        this._ignoreClick = false;
        // Pressing the trigger answers the question the tooltip was waiting to
        // answer. A finger's press is the long press itself.
        if ((e as PointerEvent).pointerType !== 'touch') this._cancelShow();
        return;
      case 'focusin':
        return this._onFocusIn(e as FocusEvent, trigger);
      case 'focusout':
        return this._onFocusOut(e as FocusEvent, trigger);
      case 'click':
        this._cancelShow();
        if (this._hasTrigger('click') && !this._ignoreClick) this.toggle();
        this._ignoreClick = false;
    }
  }

  private _onPointerEnter(e: PointerEvent) {
    if (!this._hasTrigger('hover')) return;
    if (e.pointerType === 'touch') {
      // A tap acts on the control; only a finger that rests asks for its tooltip.
      this._scheduleShow(LONG_PRESS_MS, () => {
        this._openedByTouch = true;
        this._ignoreClick = true;
      });
      return;
    }
    this._hovered = true;
    // The safe polygon means "the pointer is travelling toward the bubble" —
    // provably false once the pointer enters another tooltip's trigger. Drop
    // our own stale polygon, and close every peer now: invalidating a peer's
    // polygon without hiding it leaves the peer stuck open, because its only
    // remaining close path was eviction when *this* tooltip opens — and with
    // `show-delay` that can be much later, or never if the pointer moves on
    // before the dwell elapses (a fast sweep across a button group).
    this._stopTracking();
    let waited = performance.now() - waitedUntil < SKIP_DELAY_MS;
    for (const tooltip of tooltipInstances) {
      if (tooltip === this || tooltip._hasTrigger('manual')) continue;
      if (tooltip._hasWaited()) waited = true;
      tooltip._stopTracking();
      tooltip.hide();
    }
    // The pointer is back on the trigger: cancel a pending hide (exit-and-return).
    this._cancelHide();
    if (this.showDelay > 0 && !this.open && !waited) this._scheduleShow(this.showDelay);
    else this.show();
  }

  /** Shown to the pointer after a `show-delay`, its own or the one it skipped. */
  private _hasWaited() {
    return this.open && this._hovered && this.showDelay > 0;
  }

  private _onPointerLeave(e: PointerEvent) {
    // Cancel a still-pending show — the pointer left before the dwell elapsed.
    this._cancelShow();
    if (e.pointerType === 'touch' || !this._hasTrigger('hover')) return;
    if (!this.open) {
      this._hovered = false;
      return;
    }
    const leftAt = performance.now();
    this._tracking = true;
    // `exit` — the pointer moved off the trigger/bubble: it may come back, so
    // the whole `hide-delay` starts now. `settled` — it left and has been
    // resting in the corridor: that rest counts toward the delay.
    this._floating.handlePointerLeave(e, (reason) => {
      this._tracking = false;
      const rested = reason === 'settled' ? performance.now() - leftAt : 0;
      this._scheduleHide(this.hideDelay - rested);
    });
  }

  /** The pointer reads the bubble: that is hover too, even one that focus opened. */
  private _onBubbleEnter = (e: PointerEvent) => {
    if (e.pointerType === 'touch' || !this.open) return;
    this._hovered = true;
    this._cancelHide();
  };

  /** The safe polygon watches the bubble while it runs; past it, this does. */
  private _onBubbleLeave = () => {
    if (this._hovered && this.open && !this._tracking) this._scheduleHide(this.hideDelay);
  };

  /**
   * The bubble is drawn over the page, but a click on it would still go up to
   * the clickable row, the link or the label the tooltip is written in.
   */
  private _onBubbleClick = (e: MouseEvent) => {
    const path = e.composedPath();
    const inside = path.slice(0, path.indexOf(e.currentTarget!));
    if (inside.some((node) => node instanceof Element && node.matches(CONTROLS))) return;
    e.preventDefault();
    e.stopPropagation();
  };

  private _scheduleShow(delay: number, before?: () => void) {
    this._cancelShow();
    if (!this._hasTrigger('manual')) this._listenToDocument();
    this._showTimer = setTimeout(() => {
      this._showTimer = undefined;
      if (!this._trigger) {
        this._releaseHolds();
        return;
      }
      before?.();
      this.show();
    }, delay);
  }

  private _cancelShow() {
    clearTimeout(this._showTimer);
    this._showTimer = undefined;
    if (!this.open) this._stopListeningToDocument();
  }

  /** End the hover now, or after `delay` ms (cancellable by a pointer return). */
  private _scheduleHide(delay: number) {
    const end = () => {
      if (this._hasWaited()) waitedUntil = performance.now();
      this._hovered = false;
      if (!this._focused) this.hide();
    };
    this._cancelHide();
    if (delay > 0) this._hideTimer = setTimeout(end, delay);
    else end();
  }

  private _cancelHide() {
    clearTimeout(this._hideTimer);
    this._hideTimer = undefined;
  }

  private _onFocusIn(e: FocusEvent, trigger: HTMLElement) {
    if (!this._hasTrigger('focus')) return;
    // Keyboard focus only. A pointer click focuses the trigger too, but the
    // pointer already drives the `hover` trigger — showing on mouse focus would
    // resurrect the tooltip when a modal (e.g. `l-dialog`) restores focus to
    // the trigger on close. `:focus-visible` is exactly "focus that warrants a
    // visible affordance", matching the platform's own `title`/APG behaviour.
    // Asked of the control that took focus, which the trigger may only wrap.
    const focused = e.composedPath()[0];
    if (!(focused instanceof Element) || !focused.matches(':focus-visible')) return;
    // The control has a tooltip of its own, or a closer wrapper does: theirs.
    for (const peer of tooltipInstances) {
      if (peer === this || !peer._hasTrigger('focus')) continue;
      const inner = peer._trigger;
      if (inner && inner !== trigger && trigger.contains(inner) && e.composedPath().includes(inner))
        return;
    }
    this._focused = true;
    if (this.open) this._describe();
    // Focus is a discrete affordance — show immediately, ignoring the dwell delay.
    else this.show();
  }

  private _onFocusOut(e: FocusEvent, trigger: HTMLElement) {
    if (!this._hasTrigger('focus')) return;
    // Focus moving between the controls the trigger wraps has not left it.
    if (e.relatedTarget instanceof Node && trigger.contains(e.relatedTarget)) return;
    this._focused = false;
    if (!this._hovered || this._entersOverlay(e.relatedTarget, trigger)) this.hide();
  }

  /**
   * Focus goes into a menu or a dialog the trigger opened. The tooltip would
   * lie over it and take its first Escape, even with the pointer still here.
   */
  private _entersOverlay(next: EventTarget | null, trigger: HTMLElement) {
    if (!(next instanceof Element)) return false;
    // A shadow host stands for the control focused inside it.
    const overlay = next.shadowRoot?.querySelector(':popover-open, :modal') ?? openOverlayOf(next);
    return overlay !== null && overlay !== openOverlayOf(trigger);
  }

  // --- Document listeners, while the tooltip is open or about to open ---

  private _listenToDocument() {
    this.ownerDocument.addEventListener('keydown', this._onDocumentKeyDown, true);
    this.ownerDocument.addEventListener('pointerdown', this._onDocumentPointerDown, true);
  }

  private _stopListeningToDocument() {
    this.ownerDocument.removeEventListener('keydown', this._onDocumentKeyDown, true);
    this.ownerDocument.removeEventListener('pointerdown', this._onDocumentPointerDown, true);
  }

  /**
   * Escape pressed anywhere in the page while the tooltip is open. Captured and
   * consumed: it dismisses the tooltip and nothing else, so a dialog or menu
   * the tooltip sits in stays open (WCAG 1.4.13). A tooltip that is only about
   * to open is cancelled, and the key goes on to the page.
   */
  private _onDocumentKeyDown = (e: KeyboardEvent) => {
    if (e.key !== 'Escape') return;
    if (!this.open) {
      this._cancelShow();
      return;
    }
    // Not drawn while its trigger is scrolled out of view: the user can't see
    // what the key would dismiss, so it is meant for something else.
    if (this._floating.referenceHidden) {
      this.hide();
      return;
    }
    e.preventDefault();
    e.stopPropagation();
    this.hide();
    // Dismissed: the next tooltip waits again.
    waitedUntil = Number.NEGATIVE_INFINITY;
  };

  /** A press elsewhere hides a tooltip that no hover or focus holds open. */
  private _onDocumentPointerDown = (e: PointerEvent) => {
    if (!this.open || !(this._openedByTouch || this._hasTrigger('click'))) return;
    const path = e.composedPath();
    if (path.includes(this) || (this._trigger && path.includes(this._trigger))) return;
    this.hide();
  };

  override render() {
    // The arrow is a popover of its own, not a child of the bubble: its anchor
    // is then the trigger, which CSS can't reach from inside the bubble.
    return html`
      <div class="positioner">
        <div
          popover="manual"
          role="tooltip"
          part="body"
          data-placement=${this.placement}
          ?data-hoverable=${this.open && this._hasTrigger('hover') && !this._hasTrigger('manual')}
          @pointerenter=${this._onBubbleEnter}
          @pointerleave=${this._onBubbleLeave}
          @click=${this._onBubbleClick}
        >
          <slot></slot>
        </div>
        ${
          this.withoutArrow
            ? nothing
            : html`
                <i
                  popover="manual"
                  role="presentation"
                  part="arrow"
                  data-placement=${this.placement}
                  data-side=${this.placement.split('-')[0]}
                ></i>
              `
        }
        <div
          popover="manual"
          class="anchor"
          aria-hidden="true"
        ></div>
      </div>
    `;
  }
}
