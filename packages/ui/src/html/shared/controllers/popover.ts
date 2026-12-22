import type { ReactiveController, ReactiveControllerHost } from 'lit';
import {
  computePosition,
  autoUpdate,
  offset,
  flip,
  shift,
  arrow,
  size,
  hide as hideMiddleware,
  type Placement,
  type ReferenceElement,
} from '@floating-ui/dom';

// --- Pure geometry helpers ---

type Point = [number, number];

/**
 * How long the pointer may rest, in the corridor between the trigger and the
 * bubble, before the safe polygon gives up and hides. The polygon is only
 * re-evaluated on `pointermove`, so a pointer that leaves and immediately stops
 * emits no further event to close on — this fallback guarantees the tooltip
 * still hides. Kept short so a genuine pause while travelling toward the bubble
 * re-arms it without a visible flicker. It is *not* armed while the pointer sits
 * on the bubble or the trigger themselves — those are stable "stay open" states.
 */
const SAFE_POLYGON_REST_HIDE_MS = 200;

/** Check if a point is inside a polygon using ray-casting. */
function isPointInPolygon([px, py]: Point, polygon: Point[]) {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [xi, yi] = polygon[i];
    const [xj, yj] = polygon[j];
    if (yi >= py !== yj >= py && px <= ((xj - xi) * (py - yi)) / (yj - yi) + xi) {
      inside = !inside;
    }
  }
  return inside;
}

/** Check if a point is inside a rect. */
function isPointInRect([px, py]: Point, rect: DOMRect) {
  return px >= rect.left && px <= rect.right && py >= rect.top && py <= rect.bottom;
}

/**
 * Build a safe polygon (triangle/quadrilateral) from cursor to floating element edges.
 * Adapted from floating-ui/safePolygon.
 * @see https://github.com/floating-ui/floating-ui/blob/master/packages/react/src/safePolygon.ts
 */
function getSafePolygon(
  cursorX: number,
  cursorY: number,
  rect: DOMRect,
  refRect: DOMRect,
  placement: string,
): Point[] {
  const side = placement.split('-')[0] as 'top' | 'bottom' | 'left' | 'right';
  const buffer = 2;

  const isFloatingWider = rect.width > refRect.width;
  const isFloatingTaller = rect.height > refRect.height;

  const cursorLeaveFromRight = cursorX > rect.right - rect.width / 2;
  const cursorLeaveFromBottom = cursorY > rect.bottom - rect.height / 2;

  switch (side) {
    case 'top': {
      const c1: Point = [
        isFloatingWider
          ? cursorX + buffer / 2
          : cursorLeaveFromRight
            ? cursorX + buffer * 4
            : cursorX - buffer * 4,
        cursorY + buffer + 1,
      ];
      const c2: Point = [
        isFloatingWider
          ? cursorX - buffer / 2
          : cursorLeaveFromRight
            ? cursorX + buffer * 4
            : cursorX - buffer * 4,
        cursorY + buffer + 1,
      ];
      return [
        c1,
        c2,
        [
          rect.left,
          cursorLeaveFromRight
            ? rect.bottom - buffer
            : isFloatingWider
              ? rect.bottom - buffer
              : rect.top,
        ],
        [
          rect.right,
          cursorLeaveFromRight
            ? isFloatingWider
              ? rect.bottom - buffer
              : rect.top
            : rect.bottom - buffer,
        ],
      ];
    }
    case 'bottom': {
      const c1: Point = [
        isFloatingWider
          ? cursorX + buffer / 2
          : cursorLeaveFromRight
            ? cursorX + buffer * 4
            : cursorX - buffer * 4,
        cursorY - buffer,
      ];
      const c2: Point = [
        isFloatingWider
          ? cursorX - buffer / 2
          : cursorLeaveFromRight
            ? cursorX + buffer * 4
            : cursorX - buffer * 4,
        cursorY - buffer,
      ];
      return [
        c1,
        c2,
        [
          rect.left,
          cursorLeaveFromRight
            ? rect.top + buffer
            : isFloatingWider
              ? rect.top + buffer
              : rect.bottom,
        ],
        [
          rect.right,
          cursorLeaveFromRight
            ? isFloatingWider
              ? rect.top + buffer
              : rect.bottom
            : rect.top + buffer,
        ],
      ];
    }
    case 'left': {
      const c1: Point = [
        cursorX + buffer + 1,
        isFloatingTaller
          ? cursorY + buffer / 2
          : cursorLeaveFromBottom
            ? cursorY + buffer * 4
            : cursorY - buffer * 4,
      ];
      const c2: Point = [
        cursorX + buffer + 1,
        isFloatingTaller
          ? cursorY - buffer / 2
          : cursorLeaveFromBottom
            ? cursorY + buffer * 4
            : cursorY - buffer * 4,
      ];
      return [
        [
          cursorLeaveFromBottom
            ? rect.right - buffer
            : isFloatingTaller
              ? rect.right - buffer
              : rect.left,
          rect.top,
        ],
        [
          cursorLeaveFromBottom
            ? isFloatingTaller
              ? rect.right - buffer
              : rect.left
            : rect.right - buffer,
          rect.bottom,
        ],
        c1,
        c2,
      ];
    }
    case 'right': {
      const c1: Point = [
        cursorX - buffer,
        isFloatingTaller
          ? cursorY + buffer / 2
          : cursorLeaveFromBottom
            ? cursorY + buffer * 4
            : cursorY - buffer * 4,
      ];
      const c2: Point = [
        cursorX - buffer,
        isFloatingTaller
          ? cursorY - buffer / 2
          : cursorLeaveFromBottom
            ? cursorY + buffer * 4
            : cursorY - buffer * 4,
      ];
      return [
        [
          cursorLeaveFromBottom
            ? rect.left + buffer
            : isFloatingTaller
              ? rect.left + buffer
              : rect.right,
          rect.top,
        ],
        [
          cursorLeaveFromBottom
            ? isFloatingTaller
              ? rect.left + buffer
              : rect.right
            : rect.left + buffer,
          rect.bottom,
        ],
        c1,
        c2,
      ];
    }
    default:
      return [];
  }
}

// --- Constants ---

const STATIC_SIDE = { top: 'bottom', right: 'left', bottom: 'top', left: 'right' } as const;

const reducedMotion =
  typeof window !== 'undefined' ? window.matchMedia('(prefers-reduced-motion: reduce)') : undefined;

/**
 * The timing function of the show and hide animations: a strong ease-out, fast
 * at the start and settling gently. Without one, `animate()` runs linear: the
 * panel moves at a constant speed and stops dead, which reads as mechanical.
 */
const EASE_OUT = 'cubic-bezier(0.23, 1, 0.32, 1)';

/**
 * Where a floating element anchored on `side` of `ref` grows from: the edge
 * that faces the reference, at the middle of the stretch the two share. For a
 * point (a context menu) that is the point itself; for a trigger narrower than
 * the panel, the trigger's middle. A panel shifted clear of its reference
 * grows from the nearest end of that edge.
 */
function transformOrigin(
  side: string,
  ref: { left: number; top: number; right: number; bottom: number },
  float: { left: number; top: number; width: number; height: number },
): string {
  const along = (refStart: number, refEnd: number, start: number, size: number) => {
    const from = Math.max(refStart, start);
    const to = Math.min(refEnd, start + size);
    const mid = from <= to ? (from + to) / 2 : (refStart + refEnd) / 2;
    return Math.min(Math.max(mid - start, 0), size);
  };
  if (side === 'top' || side === 'bottom') {
    const x = along(ref.left, ref.right, float.left, float.width);
    return `${x}px ${side === 'bottom' ? 0 : float.height}px`;
  }
  const y = along(ref.top, ref.bottom, float.top, float.height);
  return `${side === 'right' ? 0 : float.width}px ${y}px`;
}

// --- Controller ---

export interface PopoverControllerConfig {
  getTriggerElement: () => HTMLElement | null;
  getFloatingElement: () => HTMLElement | null;
  getArrowElement: () => HTMLElement | null;
  /**
   * What to position against, when it is not the trigger: a point or a box
   * given as a virtual element. Returning null falls back to the trigger.
   * Only positioning reads it; the trigger keeps its ARIA state and listeners.
   */
  getReferenceElement?: () => ReferenceElement | null;
  onPlacementChange?: (placement: string) => void;
}

/**
 * Outcome of {@link PopoverController.reposition}. `stale` means the host
 * closed or retargeted again while `computePosition` was in flight — the caller
 * must not act on it, because whatever superseded it owns the element now.
 */
export type RepositionResult = 'repositioned' | 'no-anchor' | 'stale';

/** Gap kept between a `fitViewport` floating element and the viewport edge, in pixels. */
const VIEWPORT_MARGIN = 8;

export interface PositionOptions {
  placement: Placement;
  distance: number;
  /** Offset along the cross axis, in pixels (e.g. to align a submenu's first item with its trigger). */
  skidding?: number;
  fullWidth?: boolean;
  /** Floor the floating element's width at the trigger's width (`'trigger'`). */
  minWidth?: 'trigger';
  /**
   * Cap the floating element's height at the room left in the viewport on the
   * side it opens on, so content taller than that scrolls inside it instead of
   * running off screen — the element is `position: fixed`, the page cannot
   * scroll it back into view. The floating element needs `overflow: auto`.
   */
  fitViewport?: boolean;
  /**
   * Hide the floating element while its reference is scrolled out of view, so
   * it does not float over the content that took its place.
   */
  hideWhenClipped?: boolean;
  /**
   * Let the floating element cover its reference when it fits on neither side
   * of it, instead of running off screen: a submenu on a phone.
   */
  coverReference?: boolean;
  /** Smallest gap kept with the sides of the viewport when the element is shifted back into it, in pixels. */
  edgeGap?: number;
}

type TriggerHandlers = {
  onPointerEnter?: (e: PointerEvent) => void;
  onPointerLeave?: (e: PointerEvent) => void;
  onFocusIn?: (e: FocusEvent) => void;
  onFocusOut?: (e: FocusEvent) => void;
  onClick?: (e: MouseEvent) => void;
  onKeyDown?: (e: KeyboardEvent) => void;
};

export class PopoverController implements ReactiveController {
  private _host: ReactiveControllerHost & HTMLElement;
  private _config: PopoverControllerConfig;
  private _cleanupAutoUpdate?: () => void;
  private _cleanupSafePolygon?: () => void;
  private _handlers?: TriggerHandlers;
  private _triggerElement?: HTMLElement | null;
  private _currentPlacement = '';

  constructor(host: ReactiveControllerHost & HTMLElement, config: PopoverControllerConfig) {
    this._host = host;
    this._config = config;
    host.addController(this);
  }

  hostConnected() {}

  hostDisconnected() {
    this.stopPositioning();
    this.cleanupSafePolygon();
    // The floating element is leaving the tree, so the state we wrote on the
    // trigger describes nothing any more — drop the attribute rather than
    // leave a resting value claiming a relationship that no longer exists.
    this.releaseTrigger(null);
    this.removeTriggerListeners();
  }

  // --- Trigger ARIA state ---

  private _markedTrigger: Element | null = null;
  private _markedAttribute: string | null = null;
  /** The id added to an id-list attribute by `addTriggerReference`, removed on settle. */
  private _markedReference: string | null = null;

  /**
   * Write an ARIA attribute on the current trigger, remembering the element
   * written to and settling the previously marked one at `resting`.
   *
   * Remembering matters: re-resolving the trigger from `for` at teardown time
   * is wrong the moment `for` moved in between — the attribute gets stripped
   * from the new anchor, which never had it, and stays on the old one for good.
   */
  markTrigger(attribute: string, value: string, resting: string | null) {
    const next = this._config.getTriggerElement();
    if (this._markedTrigger === next && this._markedAttribute === attribute) return;
    this._settleMarked(resting);
    next?.setAttribute(attribute, value);
    this._markedTrigger = next;
    this._markedAttribute = attribute;
  }

  /**
   * Add `id` to an id-list attribute of the current trigger (`aria-describedby`)
   * without touching the ids the author wrote there: settling the mark removes
   * only that id, and the attribute only once it holds nothing else. Pass
   * `target` when the control to describe is inside the trigger.
   */
  addTriggerReference(
    attribute: string,
    id: string,
    target: Element | null = this._config.getTriggerElement(),
  ) {
    const next = target;
    if (
      this._markedTrigger === next &&
      this._markedAttribute === attribute &&
      this._markedReference === id
    ) {
      return;
    }
    this._settleMarked(null);
    const ids = (next?.getAttribute(attribute) ?? '').split(/\s+/).filter(Boolean);
    // Already named by the author: theirs to keep, so nothing to take back.
    if (!next || ids.includes(id)) {
      this._markedTrigger = null;
      this._markedAttribute = null;
      return;
    }
    next.setAttribute(attribute, [...ids, id].join(' '));
    this._markedTrigger = next;
    this._markedAttribute = attribute;
    this._markedReference = id;
  }

  /**
   * Undo `markTrigger` on the element that actually received it. Pass a resting
   * value when the trigger keeps its relationship in a closed state
   * (`aria-expanded="false"`), or `null` to remove the attribute outright.
   */
  releaseTrigger(value: string | null) {
    this._settleMarked(value);
    this._markedTrigger = null;
    this._markedAttribute = null;
  }

  private _settleMarked(value: string | null) {
    const el = this._markedTrigger;
    const attribute = this._markedAttribute;
    const reference = this._markedReference;
    this._markedReference = null;
    if (!el || !attribute) return;
    if (reference !== null) {
      // An id-list mark: take back our id only, keep the author's.
      const rest = (el.getAttribute(attribute) ?? '')
        .split(/\s+/)
        .filter((token) => token && token !== reference);
      if (rest.length) el.setAttribute(attribute, rest.join(' '));
      else el.removeAttribute(attribute);
      return;
    }
    if (value === null) el.removeAttribute(attribute);
    else el.setAttribute(attribute, value);
  }

  get currentPlacement() {
    return this._currentPlacement;
  }

  // --- Positioning ---

  private _reference(): ReferenceElement | null {
    return this._config.getReferenceElement?.() ?? this._config.getTriggerElement();
  }

  async updatePosition(options: PositionOptions) {
    const trigger = this._reference();
    const floating = this._config.getFloatingElement();
    const arrowEl = this._config.getArrowElement();
    if (!trigger || !floating) return;

    // With no `autoUpdate` loop running this is a fresh placement (an open, a
    // retarget): drop the height cap the last one left, or `flip` measures the
    // capped panel, finds that it fits, and keeps it squeezed on the cramped
    // side. Ticks of a running loop keep the cap, which holds the scroll
    // position of the content inside.
    if (options.fitViewport && !this._cleanupAutoUpdate) floating.style.maxHeight = '';

    const middleware = [
      offset({ mainAxis: options.distance, crossAxis: options.skidding ?? 0 }),
      // Size before flip/shift so the adopted floor feeds collision detection.
      ...(options.minWidth === 'trigger'
        ? [
            size({
              apply({ rects, elements }) {
                elements.floating.style.minWidth = `${rects.reference.width}px`;
              },
            }),
          ]
        : []),
      flip(),
      shift({ crossAxis: options.coverReference ?? false, padding: options.edgeGap ?? 0 }),
      // After flip/shift, so the room measured is the one on the final side.
      ...(options.fitViewport
        ? [
            size({
              padding: VIEWPORT_MARGIN,
              apply({ availableHeight, elements }) {
                elements.floating.style.maxHeight = `${Math.max(0, availableHeight)}px`;
              },
            }),
          ]
        : []),
      ...(arrowEl ? [arrow({ element: arrowEl, padding: 8 })] : []),
      ...(options.hideWhenClipped ? [hideMiddleware()] : []),
    ];

    const { x, y, placement, middlewareData } = await computePosition(trigger, floating, {
      placement: options.placement,
      strategy: 'fixed',
      middleware,
    });

    Object.assign(floating.style, {
      position: 'fixed',
      left: options.fullWidth ? '0px' : `${x}px`,
      top: `${y}px`,
      width: options.fullWidth ? '100vw' : '',
    });

    // The `size` middleware (above) sets minWidth when syncing; clear it otherwise.
    if (options.minWidth !== 'trigger') floating.style.minWidth = '';
    if (!options.fitViewport) floating.style.maxHeight = '';
    if (options.hideWhenClipped) {
      floating.style.visibility = middlewareData.hide?.referenceHidden ? 'hidden' : '';
    }

    // The show and hide animations scale the element from the point it is
    // anchored to, not from its center. Offset sizes, not the bounding rect: a
    // running scale would skew the latter.
    floating.style.transformOrigin = transformOrigin(
      placement.split('-')[0],
      trigger.getBoundingClientRect(),
      {
        left: options.fullWidth ? 0 : x,
        top: y,
        width: floating.offsetWidth,
        height: floating.offsetHeight,
      },
    );

    if (placement !== this._currentPlacement) {
      this._currentPlacement = placement;
      this._config.onPlacementChange?.(placement);
    }

    if (middlewareData.arrow && arrowEl) {
      const { x: ax, y: ay } = middlewareData.arrow;
      const side = STATIC_SIDE[placement.split('-')[0] as keyof typeof STATIC_SIDE];
      // All four sides: an offset left over from the previous placement would
      // fight the new one, and `right` wins over `left` in a right-to-left page.
      Object.assign(arrowEl.style, {
        right: '',
        bottom: '',
        left: ax != null ? `${ax}px` : '',
        top: ay != null ? `${ay}px` : '',
        [side]: `${-arrowEl.offsetWidth / 2}px`,
      });
    }
  }

  startPositioning(options: PositionOptions) {
    const trigger = this._reference();
    const floating = this._config.getFloatingElement();
    if (!trigger || !floating) return;

    // Cleared before `autoUpdate`, whose first update runs synchronously inside
    // the call: that one is a fresh placement for `updatePosition`.
    this.stopPositioning();
    this._cleanupAutoUpdate = autoUpdate(trigger, floating, () => this.updatePosition(options));
  }

  /**
   * Re-anchor an already-open floating element onto the current trigger.
   *
   * `startPositioning`'s `autoUpdate` observers are bound to whichever element
   * was the trigger when it ran, so they never see a retarget — the loop keeps
   * watching the old anchor while `updatePosition` resolves the new one. Tear
   * it down before recomputing, or the stale cleanup leaks and two loops drive
   * the same floating element.
   *
   * `isCurrent` is re-checked after the await, which is a real gap:
   * `computePosition` is async, so the host may have closed or retargeted again
   * meanwhile. Re-arming `autoUpdate` past that point would strand a loop on a
   * hidden element — the host's close path has already run its own
   * `stopPositioning` and will never run another.
   */
  async reposition(options: PositionOptions, isCurrent: () => boolean): Promise<RepositionResult> {
    if (!this._reference()) return 'no-anchor';
    this.stopPositioning();
    await this.updatePosition(options);
    if (!isCurrent()) return 'stale';
    this.startPositioning(options);
    return 'repositioned';
  }

  stopPositioning() {
    this._cleanupAutoUpdate?.();
    this._cleanupAutoUpdate = undefined;
  }

  // --- Safe polygon ---

  handlePointerLeave(e: PointerEvent, onHide: (reason: 'exit' | 'settled') => void) {
    const floating = this._config.getFloatingElement();
    const trigger = this._config.getTriggerElement();
    if (!floating || !trigger) {
      onHide('exit');
      return;
    }

    const cursorX = e.clientX;
    const cursorY = e.clientY;

    // Armed only while the pointer sits in the corridor between the trigger and
    // the bubble: there we cannot tell "paused mid-travel" from "gone" without
    // waiting, so if no further `pointermove` re-evaluates the polygon the
    // pointer has settled and we hide. On the bubble or the trigger themselves
    // the answer is unambiguous — stay open — so the timer is cleared, never
    // armed (otherwise a pointer resting on the bubble to read it would hide).
    let fallback: ReturnType<typeof setTimeout> | undefined;

    const hide = (reason: 'exit' | 'settled') => {
      cleanup();
      onHide(reason);
    };

    // Stable "stay open" surface (bubble or trigger): cancel any pending rest-hide.
    const stayOpen = () => clearTimeout(fallback);

    // Transient corridor: keep open, but hide if the pointer comes to rest here.
    const armRestHide = () => {
      clearTimeout(fallback);
      fallback = setTimeout(() => hide('settled'), SAFE_POLYGON_REST_HIDE_MS);
    };

    const onMove = (moveEvent: PointerEvent) => {
      const { clientX: mx, clientY: my } = moveEvent;
      const cursor: Point = [mx, my];
      const rect = floating.getBoundingClientRect();
      const refRect = trigger.getBoundingClientRect();
      const side = this._currentPlacement.split('-')[0];

      if (isPointInRect(cursor, rect)) {
        stayOpen();
        return;
      }
      if (isPointInRect(cursor, refRect)) {
        stayOpen();
        return;
      }

      if (
        (side === 'top' && cursorY >= refRect.bottom - 1) ||
        (side === 'bottom' && cursorY <= refRect.top + 1) ||
        (side === 'left' && cursorX >= refRect.right - 1) ||
        (side === 'right' && cursorX <= refRect.left + 1)
      ) {
        hide('exit');
        return;
      }

      const polygon = getSafePolygon(cursorX, cursorY, rect, refRect, this._currentPlacement);
      if (isPointInPolygon(cursor, polygon)) {
        armRestHide();
        return;
      }

      hide('exit');
    };

    const cleanup = () => {
      clearTimeout(fallback);
      document.removeEventListener('pointermove', onMove);
    };

    document.addEventListener('pointermove', onMove);
    // Arm immediately: a leave with no subsequent move (flick-and-stop) lands in
    // the corridor and must still hide once the pointer has settled.
    armRestHide();

    this._cleanupSafePolygon?.();
    this._cleanupSafePolygon = cleanup;
  }

  cleanupSafePolygon() {
    this._cleanupSafePolygon?.();
    this._cleanupSafePolygon = undefined;
  }

  // --- Trigger listener management ---

  addTriggerListeners(handlers: TriggerHandlers) {
    const trigger = this._config.getTriggerElement();
    if (!trigger) return;

    this._handlers = handlers;
    this._triggerElement = trigger;

    if (handlers.onPointerEnter)
      trigger.addEventListener('pointerenter', handlers.onPointerEnter as EventListener);
    if (handlers.onPointerLeave)
      trigger.addEventListener('pointerleave', handlers.onPointerLeave as EventListener);
    if (handlers.onFocusIn)
      trigger.addEventListener('focusin', handlers.onFocusIn as EventListener);
    if (handlers.onFocusOut)
      trigger.addEventListener('focusout', handlers.onFocusOut as EventListener);
    if (handlers.onClick) trigger.addEventListener('click', handlers.onClick as EventListener);
    if (handlers.onKeyDown)
      trigger.addEventListener('keydown', handlers.onKeyDown as EventListener);
  }

  removeTriggerListeners(triggerOverride?: HTMLElement | null) {
    const trigger = triggerOverride ?? this._triggerElement;
    const handlers = this._handlers;
    if (!trigger || !handlers) return;

    if (handlers.onPointerEnter)
      trigger.removeEventListener('pointerenter', handlers.onPointerEnter as EventListener);
    if (handlers.onPointerLeave)
      trigger.removeEventListener('pointerleave', handlers.onPointerLeave as EventListener);
    if (handlers.onFocusIn)
      trigger.removeEventListener('focusin', handlers.onFocusIn as EventListener);
    if (handlers.onFocusOut)
      trigger.removeEventListener('focusout', handlers.onFocusOut as EventListener);
    if (handlers.onClick) trigger.removeEventListener('click', handlers.onClick as EventListener);
    if (handlers.onKeyDown)
      trigger.removeEventListener('keydown', handlers.onKeyDown as EventListener);

    if (!triggerOverride) {
      this._handlers = undefined;
      this._triggerElement = undefined;
    }
  }

  // --- Animation ---

  /**
   * The host's `--show-duration` / `--hide-duration`, in ms. Accepts a CSS time
   * or a bare number of ms (`150`, `150ms` and `0.15s` all read as 150); falls
   * back to 150 when unset or unparsable.
   */
  durationOf(prop: '--show-duration' | '--hide-duration'): number {
    const raw = getComputedStyle(this._host).getPropertyValue(prop).trim().toLowerCase();
    const parsed = parseFloat(raw);
    if (Number.isNaN(parsed)) return 150;
    return raw.endsWith('s') && !raw.endsWith('ms') ? parsed * 1000 : parsed;
  }

  /** Fade/scale `el` in over `duration` ms — the host's `--show-duration` by default. */
  async animateShow(
    el: HTMLElement,
    duration = this.durationOf('--show-duration'),
    keyframes?: Keyframe[],
  ) {
    const d = reducedMotion?.matches ? 0 : duration;
    el.getAnimations().forEach((a) => a.cancel());
    el.animate(
      keyframes ?? [
        { opacity: 0, scale: 0.96 },
        { opacity: 1, scale: 1 },
      ],
      { duration: d, easing: EASE_OUT, fill: 'forwards' },
    );
  }

  /**
   * Fade/scale `el` out over `duration` ms — the host's `--hide-duration` by default.
   *
   * Resolves `false` when the animation is cancelled before it ends: a show
   * took over, or the panel left the document. The caller then leaves the
   * panel as it is. Awaiting `finished` directly would reject with an
   * `AbortError` nobody catches.
   */
  async animateHide(
    el: HTMLElement,
    duration = this.durationOf('--hide-duration'),
    keyframes?: Keyframe[],
  ): Promise<boolean> {
    const d = reducedMotion?.matches ? 0 : duration;
    const anim = el.animate(
      keyframes ?? [
        { opacity: 1, scale: 1 },
        { opacity: 0, scale: 0.96 },
      ],
      { duration: d, easing: EASE_OUT, fill: 'forwards' },
    );
    return anim.finished.then(
      () => true,
      () => false,
    );
  }
}
