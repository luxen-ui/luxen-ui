import 'iconify-icon';
/* eslint-disable no-shadow -- the local `toast` HTMLElement intentionally
   shadows the module-level `toast()` export; renaming would touch ~50 lines
   without behavioral benefit. */
import { LuxenElement } from '../../shared/luxen-element.js';
import { LocalizeController } from '../../shared/localize.js';
import { topModal } from '../../shared/top-modal.js';
import { property } from 'lit/decorators.js';
import { tagName, cls, uniqueId } from '../../registry.js';
import { hostOf, overlayTakesEscape } from './modal.js';
import {
  ToastShowEvent,
  ToastAfterShowEvent,
  ToastHideEvent,
  ToastAfterHideEvent,
} from './events.js';
export {
  ToastShowEvent,
  ToastAfterShowEvent,
  ToastHideEvent,
  ToastAfterHideEvent,
} from './events.js';

declare global {
  interface Element {
    /** @see https://developer.mozilla.org/en-US/docs/Web/API/Element/setHTML */
    setHTML(input: string, options?: Record<string, unknown>): void;
  }
}

/** `HTMLElement` does not exist on a server, where importing this module must not throw. */
const ItemBase = globalThis.HTMLElement ?? class {};

/** A toast, as `toast()` returns it — no render, no shadow DOM. */
export class ToastItem extends ItemBase {
  /** @internal Set by the stack that shows the toast. */
  _dismiss?: () => void;

  /** Dismisses the toast before its time. */
  hide() {
    this._dismiss?.();
  }
}

export type ToastVariant = 'info' | 'success' | 'warning' | 'danger';

export type ToastPlacement =
  | 'top-start'
  | 'top-center'
  | 'top-end'
  | 'bottom-start'
  | 'bottom-center'
  | 'bottom-end';

interface ToastOptionsBase {
  /** Optional heading text displayed above the message. */
  heading?: string;
  /** Override the element's variant for this toast. */
  variant?: ToastVariant;
  /**
   * Override auto-dismiss duration (ms) for this toast. 0 = no auto-dismiss,
   * which is the default of a `danger` toast.
   */
  duration?: number;
  /** Iconify icon name (e.g. 'lucide:check'). Replaces the accent bar. */
  icon?: string;
  /** Show a countdown progress bar at the bottom. Default `false`. */
  timer?: boolean;
}

export type ToastOptions =
  | (ToastOptionsBase & { /** The message text to display. */ text: string; html?: never })
  | (ToastOptionsBase & {
      text?: never;
      /** HTML content (sanitized via the Sanitizer API). */ html: string;
    });

/** Why a countdown waits. It runs only once no reason is left. */
type Hold = 'hover' | 'focus' | 'swipe' | 'hidden' | 'disconnected';

interface TimerState {
  remaining: number;
  startTime: number;
  timeoutId: number;
  holds: Set<Hold>;
}

interface ToastEventMap {
  show: ToastShowEvent;
  'after-show': ToastAfterShowEvent;
  hide: ToastHideEvent;
  'after-hide': ToastAfterHideEvent;
}

/**
 * @summary A short notification that doesn't block the page.
 *
 * A container that generates toast items internally.
 * @customElement l-toast
 *
 * @event show - Emitted when a toast is about to show, before it is in the page. Cancelable. Properties: `toast`.
 * @event after-show - Emitted after the show animation completes, unless the toast was dismissed meanwhile. Not cancelable. Properties: `toast`.
 * @event hide - Emitted when a toast begins to hide. Cancelable. Properties: `toast`.
 * @event after-hide - Emitted after the hide animation completes and the toast is removed. Not cancelable. Properties: `toast`.
 *
 * @cssproperty [--gap=0.5rem] - Gap between stacked toast items.
 * @cssproperty [--width=28rem] - Width of the toast stack, never wider than the screen.
 * @cssproperty [--show-duration=200ms] - Duration of the show animation.
 * @cssproperty [--hide-duration=200ms] - Duration of the hide animation.
 *
 * @cssClass .l-toast-accent - The accent bar at the start of the toast, colored by variant.
 * @cssClass .l-toast-icon - The leading icon, colored by variant (replaces the accent bar).
 * @cssClass .l-toast-content - The content column wrapping the heading and message.
 * @cssClass .l-toast-heading - The heading.
 * @cssClass .l-toast-message - The message.
 * @cssClass .l-toast-timer - The countdown progress bar (for timed toasts).
 */
// oxlint-disable-next-line typescript/no-unsafe-declaration-merging -- typed addEventListener overloads merged below; no uninitialized properties.
export class Toast extends LuxenElement {
  /** Use light DOM — no Shadow DOM. */
  override createRenderRoot() {
    return this;
  }

  /**
   * Position of the toast stack on the screen. `start` and `end` follow the
   * reading direction. The newest toast is the closest to the edge.
   */
  @property({ reflect: true }) placement: ToastPlacement = 'top-end';

  /**
   * Default auto-dismiss delay in milliseconds. 0 disables auto-dismiss. A
   * `danger` toast ignores it: it stays until dismissed, unless its own options
   * set a `duration`.
   */
  @property({ type: Number, reflect: true }) duration = 5000;

  /** Default variant for toast items: `info`, `success`, `warning`, `danger`. */
  @property({ reflect: true }) variant?: ToastVariant;

  private _localize = new LocalizeController(this);
  private _timers = new WeakMap<HTMLElement, TimerState>();
  private _positionCache = new WeakMap<Element, DOMRect>();
  /** Toasts on their way out: still in the page, already dismissed. */
  private _leaving = new WeakSet<HTMLElement>();
  /** Drops the wait for the animation a toast is playing. */
  private _pending = new WeakMap<HTMLElement, () => void>();
  /** What had the focus before it entered the stack. */
  private _focusedBefore: HTMLElement | null = null;
  private _escapeTaken = false;

  /** Holds the place of the stack in the page while a modal dialog has it. */
  private _placeholder: Comment | null = null;
  private _modal: HTMLDialogElement | null = null;
  private _moving = false;

  override connectedCallback() {
    super.connectedCallback();
    this.popover = 'manual';
    this.setAttribute('role', 'log');
    this.setAttribute('aria-live', 'polite');
    this.setAttribute('aria-relevant', 'additions');

    document.addEventListener('keydown', this._onKeyDownCapture, true);
    document.addEventListener('keydown', this._onKeyDown);
    document.addEventListener('visibilitychange', this._onVisibilityChange);
    // Captured, as neither event bubbles: `toggle` for a `<dialog>` of the
    // page, `after-show` for one in a shadow root (`l-dialog`).
    document.addEventListener('toggle', this._onOverlayOpen, true);
    document.addEventListener('after-show', this._onOverlayOpen, true);

    // Taken out of the page and put back: the browser closed the popover.
    if (this._items.length > 0 && !this.matches(':popover-open')) this.showPopover();
    for (const item of this._items) {
      this._release(item, 'hover');
      if (!this._hasFocus(item)) this._release(item, 'focus');
      this._release(item, 'disconnected');
    }
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    document.removeEventListener('keydown', this._onKeyDownCapture, true);
    document.removeEventListener('keydown', this._onKeyDown);
    document.removeEventListener('visibilitychange', this._onVisibilityChange);
    document.removeEventListener('toggle', this._onOverlayOpen, true);
    document.removeEventListener('after-show', this._onOverlayOpen, true);
    for (const item of this._items) this._hold(item, 'disconnected');
    // The dialog that had the stack was removed from the page, the stack in it.
    if (!this._moving && this._placeholder) queueMicrotask(() => this._leaveModal());
  }

  private get _items(): HTMLElement[] {
    return [...this.querySelectorAll<HTMLElement>(`:scope > ${tagName('toast-item')}`)];
  }

  private _hasFocus(toast: HTMLElement): boolean {
    return toast.contains((this.getRootNode() as Document | ShadowRoot).activeElement);
  }

  /** Create and show a toast notification. Call `hide()` on the returned toast to dismiss it early. */
  toast(options: ToastOptions): ToastItem {
    const { heading, variant = this.variant } = options;
    // An error is not missed because the user looked away.
    const duration = options.duration ?? (variant === 'danger' ? 0 : this.duration);

    // Build toast DOM
    const uid = uniqueId('toast');
    const toast = document.createElement(tagName('toast-item')) as ToastItem;
    toast._dismiss = () => this._hideToast(toast);
    if (variant) toast.setAttribute('variant', variant);
    toast.setAttribute('role', variant === 'danger' ? 'alert' : 'status');
    toast.setAttribute('aria-atomic', 'true');

    if (options.icon) {
      const icon = document.createElement('iconify-icon');
      icon.setAttribute('icon', options.icon);
      icon.setAttribute('width', '20');
      icon.setAttribute('height', '20');
      icon.setAttribute('aria-hidden', 'true');
      icon.className = cls('toast-icon');
      toast.appendChild(icon);
    } else {
      const accent = document.createElement('div');
      accent.className = cls('toast-accent');
      accent.setAttribute('aria-hidden', 'true');
      toast.appendChild(accent);
    }

    const content = document.createElement('div');
    content.className = cls('toast-content');

    const textWrap = document.createElement('div');

    if (heading) {
      const headingEl = document.createElement('div');
      headingEl.id = `${uid}-heading`;
      headingEl.className = cls('toast-heading');
      headingEl.textContent = heading;
      textWrap.appendChild(headingEl);
      toast.setAttribute('aria-labelledby', `${uid}-heading`);
    }

    const messageEl = document.createElement('div');
    messageEl.id = `${uid}-message`;
    messageEl.className = cls('toast-message');
    if (options.text !== undefined) {
      messageEl.textContent = options.text;
    } else if (typeof messageEl.setHTML === 'function') {
      messageEl.setHTML(options.html);
    } else {
      // No Sanitizer API (Safari): the text alone, which needs no sanitizing.
      const { body } = new DOMParser().parseFromString(options.html, 'text/html');
      messageEl.textContent = body.textContent;
    }
    textWrap.appendChild(messageEl);
    toast.setAttribute(heading ? 'aria-describedby' : 'aria-labelledby', `${uid}-message`);

    content.appendChild(textWrap);
    toast.appendChild(content);

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = cls('close');
    closeBtn.setAttribute('data-appearance', 'ring');
    closeBtn.setAttribute('aria-label', this._localize.term('close'));
    closeBtn.addEventListener('click', () => this._hideToast(toast));
    toast.appendChild(closeBtn);

    // Timer bar (opt-in)
    if (options.timer && duration > 0 && isFinite(duration)) {
      const timerBar = document.createElement('div');
      timerBar.className = cls('toast-timer');
      timerBar.setAttribute('aria-hidden', 'true');
      timerBar.style.setProperty('--_timer-duration', `${duration}ms`);
      toast.appendChild(timerBar);
    }

    if (!this.dispatchEvent(new ToastShowEvent(toast))) return toast;

    this._followModal();
    // FLIP: capture existing positions
    this._capturePositions();

    // The newest toast is the first child in every placement: closest to the
    // edge of the screen (a bottom stack is laid out in reverse), first reached
    // by Tab, first dismissed by Escape. `showing` is set right away, not in an
    // animation frame, which a hidden tab never runs: `@starting-style` animates.
    toast.setAttribute('showing', '');
    this.prepend(toast);
    this._raise();
    this._animatePositions();
    this._afterTransition(toast, () => this.dispatchEvent(new ToastAfterShowEvent(toast)), true);

    // Auto-dismiss timer (0 or Infinity = persistent)
    if (duration > 0 && isFinite(duration)) this._startTimer(toast, duration);

    toast.addEventListener('pointerenter', () => this._hold(toast, 'hover'));
    toast.addEventListener('pointerleave', () => this._release(toast, 'hover'));
    toast.addEventListener('focusin', (e) => {
      const from = e.relatedTarget;
      if (from instanceof HTMLElement && !this.contains(from)) this._focusedBefore = from;
      this._hold(toast, 'focus');
    });
    toast.addEventListener('focusout', (e) => {
      if (!toast.contains(e.relatedTarget as Node | null)) this._release(toast, 'focus');
    });

    // ── Swipe-to-dismiss ──────────────────────────────────────────────────────

    let swipeStart: { x: number; y: number } | null = null;
    let swiping = false;

    toast.addEventListener('pointerdown', (e: PointerEvent) => {
      // A mouse drag selects the text, to copy an error reference.
      if (e.button !== 0 || e.pointerType === 'mouse') return;
      if ((e.target as Element).closest('button, a, [role="button"]')) return;
      swipeStart = { x: e.clientX, y: e.clientY };
      swiping = false;
      toast.setPointerCapture(e.pointerId);
      toast.style.transition = 'none';
    });

    /** Ends the gesture, and puts the toast back in place. */
    const endSwipe = () => {
      swipeStart = null;
      swiping = false;
      toast.style.transition = '';
      toast.style.transform = '';
      toast.style.opacity = '';
      this._release(toast, 'swipe');
    };

    // Only toward the edge of the screen the stack sits on, never inward
    const clampDelta = (dx: number) => {
      if (this.placement.endsWith('-center')) return dx;
      const onLeft = this.placement.endsWith('-start') !== this.matches(':dir(rtl)');
      return onLeft ? Math.min(dx, 0) : Math.max(dx, 0);
    };

    toast.addEventListener('pointermove', (e: PointerEvent) => {
      if (!swipeStart) return;
      const deltaX = clampDelta(e.clientX - swipeStart.x);
      const deltaY = e.clientY - swipeStart.y;

      const buffer = e.pointerType === 'touch' ? 10 : 2;
      if (!swiping && Math.abs(deltaX) < buffer) return;

      // If vertical movement dominates, cancel swipe tracking
      if (!swiping && Math.abs(deltaY) > Math.abs(deltaX)) {
        endSwipe();
        return;
      }

      swiping = true;
      this._hold(toast, 'swipe');
      toast.style.transform = `translateX(${deltaX}px)`;
      toast.style.opacity = `${1 - Math.abs(deltaX) / 300}`;
    });

    toast.addEventListener('pointerup', (e: PointerEvent) => {
      if (!swipeStart) return;
      const deltaX = clampDelta(e.clientX - swipeStart.x);
      if (swiping && Math.abs(deltaX) > 50) {
        toast.style.transition = '';
        if (this._hideToast(toast, Math.sign(deltaX))) {
          swipeStart = null;
          return;
        }
      }
      endSwipe();
    });
    // The browser took the gesture over, to scroll the page.
    toast.addEventListener('pointercancel', endSwipe);

    return toast;
  }

  // ── Timer management ──────────────────────────────────────────────────────────

  private _startTimer(toast: HTMLElement, duration: number) {
    const holds = new Set<Hold>(['disconnected']);
    if (document.hidden) holds.add('hidden');
    this._timers.set(toast, { remaining: duration, startTime: 0, timeoutId: 0, holds });
    if (holds.has('hidden')) for (const anim of this._timerBar(toast)) anim.pause();
    if (this.isConnected) this._release(toast, 'disconnected');
  }

  /** Pauses the countdown for one more reason. */
  private _hold(toast: HTMLElement, reason: Hold) {
    const timer = this._timers.get(toast);
    if (!timer) return;
    if (timer.holds.size === 0) {
      clearTimeout(timer.timeoutId);
      timer.remaining = Math.max(0, timer.remaining - (performance.now() - timer.startTime));
    }
    timer.holds.add(reason);
    // The Web Animations API pauses the countdown bar. CSS `animation-play-state`
    // cannot be used here because browsers defer style recalculations while the tab is
    // hidden, so the animation runs to completion before the style change takes effect.
    for (const anim of this._timerBar(toast)) anim.pause();
  }

  /** Drops a reason to wait, and resumes the countdown when it was the last one. */
  private _release(toast: HTMLElement, reason: Hold) {
    const timer = this._timers.get(toast);
    if (!timer || !timer.holds.delete(reason) || timer.holds.size > 0) return;
    timer.startTime = performance.now();
    timer.timeoutId = window.setTimeout(() => {
      this._timers.delete(toast);
      this._hideToast(toast);
    }, timer.remaining);
    for (const anim of this._timerBar(toast)) if (anim.playState === 'paused') anim.play();
  }

  private _timerBar(toast: HTMLElement): Animation[] {
    return toast.querySelector(`.${cls('toast-timer')}`)?.getAnimations() ?? [];
  }

  // ── Hide a toast ──────────────────────────────────────────────────────────────

  /**
   * Dismisses a toast; `swipe` is the side it was swiped to (-1 or 1). Returns
   * false when it stays: already leaving, or kept by a `hide` listener.
   */
  private _hideToast(toast: HTMLElement, swipe = 0): boolean {
    if (toast.parentNode !== this || this._leaving.has(toast)) return false;
    if (!this.dispatchEvent(new ToastHideEvent(toast))) return false;

    clearTimeout(this._timers.get(toast)?.timeoutId);
    this._timers.delete(toast);
    this._leaving.add(toast);

    // Remove `showing` to trigger the exit transition
    toast.removeAttribute('showing');
    if (swipe) {
      toast.style.transform = `translateX(${swipe * 120}%)`;
      toast.style.opacity = '0';
    }
    if (this._hasFocus(toast)) this._moveFocusFrom(toast);

    this._afterTransition(toast, () => {
      this._capturePositions();
      toast.remove();
      this._animatePositions();

      if (this._items.length === 0) {
        if (this.matches(':popover-open')) this.hidePopover();
        this._leaveModal();
      }
      this.dispatchEvent(new ToastAfterHideEvent(toast));
    });
    return true;
  }

  /**
   * The focus would fall back to the page with the button that had it. On the
   * keyboard it goes to the next toast, to dismiss it too; otherwise back to
   * where it was, as a focused toast stays.
   */
  private _moveFocusFrom(toast: HTMLElement) {
    const next = this._items.find((item) => !this._leaving.has(item));
    const target =
      next && toast.querySelector(':focus-visible')
        ? next.querySelector<HTMLElement>(`:scope > .${cls('close')}`)
        : this._focusedBefore;
    if (target?.isConnected) target.focus({ preventScroll: true });
  }

  /**
   * Runs `callback` once the toast's own transition ends, or at once when it
   * lasts 0s (reduced motion): `transitionend` never fires then. `later` waits
   * for the caller of `toast()` to have the toast in hand first. A new
   * transition drops the callback of the one it interrupts.
   */
  private _afterTransition(toast: HTMLElement, callback: () => void, later = false) {
    this._pending.get(toast)?.();

    let timer: ReturnType<typeof setTimeout> | undefined;
    const stop = () => {
      clearTimeout(timer);
      toast.removeEventListener('transitionend', onEnd);
      this._pending.delete(toast);
    };
    const finish = () => {
      stop();
      callback();
    };
    const onEnd = (e: TransitionEvent) => {
      if (e.target === toast) finish();
    };

    const duration = parseFloat(getComputedStyle(toast).transitionDuration) * 1000;
    if (!duration && !later) {
      finish();
      return;
    }
    // The timer also covers a transition that never starts (nothing had changed
    // yet, a hidden tab), whose `transitionend` never fires.
    timer = setTimeout(finish, duration ? duration + 50 : 0);
    toast.addEventListener('transitionend', onEnd);
    this._pending.set(toast, stop);
  }

  // ── Modal dialog ──────────────────────────────────────────────────────────────
  // While a modal dialog is open, the browser makes everything outside it inert,
  // the top layer included: a toast there can be neither clicked nor read by a
  // screen reader. The stack lives inside the dialog until it closes.

  private _onOverlayOpen = (e: Event) => {
    if (e.target === this || this._items.length === 0) return;
    if (this._followModal()) this._raise();
  };

  /** Moves the stack to where the user can reach it. Returns whether it moved. */
  private _followModal(): boolean {
    if (!this.isConnected) return false;
    const modal = topModal();
    if (modal === this._modal) return false;
    if (!modal) return this._leaveModal();

    const host = hostOf(modal);
    if (!host || host.contains(this)) return false;
    if (!this._placeholder) {
      this._placeholder = document.createComment('');
      this.before(this._placeholder);
    }
    this._modal?.removeEventListener('close', this._onModalClose);
    this._modal = modal;
    modal.addEventListener('close', this._onModalClose);
    this._moveTo(host, null);
    return true;
  }

  private _onModalClose = (e: Event) => {
    if (e.target !== this._modal) return;
    this._leaveModal();
    // The dialog under it, if any, is now the one in use.
    if (this._items.length > 0 && this._followModal()) this._raise();
  };

  /** Puts the stack back where the page has it. */
  private _leaveModal(): boolean {
    const placeholder = this._placeholder;
    this._modal?.removeEventListener('close', this._onModalClose);
    this._modal = null;
    this._placeholder = null;
    if (!placeholder?.parentNode) return false;
    this._moveTo(placeholder.parentNode, placeholder);
    placeholder.remove();
    return true;
  }

  private _moveTo(parent: Node, before: Node | null) {
    this._moving = true;
    try {
      // Keeps the toasts' animations and focus going, where supported.
      if ('moveBefore' in parent && this.isConnected && parent.isConnected) {
        (parent as Element & Pick<Node, 'insertBefore'>).moveBefore(this, before);
      } else {
        parent.insertBefore(this, before);
      }
    } finally {
      this._moving = false;
    }
  }

  /** Shows the stack above every overlay opened since it was last shown. */
  private _raise() {
    if (!this.isConnected) return;
    if (this.matches(':popover-open')) this.hidePopover();
    this.showPopover();
  }

  // ── FLIP animation for reordering ─────────────────────────────────────────────

  private _capturePositions() {
    for (const child of this._items) {
      this._positionCache.set(child, child.getBoundingClientRect());
    }
  }

  private _animatePositions() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    for (const child of this._items) {
      const oldRect = this._positionCache.get(child);
      if (!oldRect) continue;

      const newRect = child.getBoundingClientRect();
      const deltaY = oldRect.top - newRect.top;

      if (Math.abs(deltaY) < 1) continue;

      child.animate([{ transform: `translateY(${deltaY}px)` }, { transform: 'translateY(0)' }], {
        duration: 200,
        easing: 'cubic-bezier(0.2, 0, 0, 1)',
      });
    }
  }

  // ── Document visibility ──────────────────────────────────────────────────────

  private _onVisibilityChange = () => {
    for (const item of this._items) {
      if (document.hidden) this._hold(item, 'hidden');
      else this._release(item, 'hidden');
    }
  };

  // ── Keyboard ──────────────────────────────────────────────────────────────────

  // Read before anyone reacts to the press: an overlay may close at once.
  private _onKeyDownCapture = (e: KeyboardEvent) => {
    if (e.key === 'Escape' && this._items.length > 0) {
      this._escapeTaken = overlayTakesEscape(e, this);
    }
  };

  private _onKeyDown = (e: KeyboardEvent) => {
    if (e.key !== 'Escape' || e.defaultPrevented || e.isComposing || this._escapeTaken) return;
    const latest = this._items.find((item) => !this._leaving.has(item));
    if (!latest) return;
    e.preventDefault();
    this._hideToast(latest);
  };
}

// ── Standalone function ───────────────────────────────────────────────────────

let _defaultInstance: Toast | null = null;

function _getDefault(): Toast {
  if (!_defaultInstance || !_defaultInstance.isConnected) {
    _defaultInstance =
      document.querySelector(tagName('toast')) ??
      (document.createElement(tagName('toast')) as Toast);
    if (!_defaultInstance.isConnected) {
      document.body.appendChild(_defaultInstance);
    }
  }
  return _defaultInstance;
}

/** Show a toast notification. Auto-creates `<l-toast>` if none exists in the DOM. */
export function toast(options: ToastOptions): ToastItem {
  return _getDefault().toast(options);
}

// Narrows the (globally-typed) `show`/`hide`/`after-*` listeners to this
// element's `Toast*Event` subclasses, which carry the extra `toast` property.
// See the SegmentedControl interface in segmented-control.ts for the full rationale and the gotchas.
export interface Toast {
  addEventListener<K extends keyof ToastEventMap>(
    type: K,
    listener: (this: Toast, ev: ToastEventMap[K]) => void,
    options?: boolean | AddEventListenerOptions,
  ): void;
  addEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject,
    options?: boolean | AddEventListenerOptions,
  ): void;
  removeEventListener<K extends keyof ToastEventMap>(
    type: K,
    listener: (this: Toast, ev: ToastEventMap[K]) => void,
    options?: boolean | EventListenerOptions,
  ): void;
  removeEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject,
    options?: boolean | EventListenerOptions,
  ): void;
}
