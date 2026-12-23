import type { ReactiveControllerHost } from 'lit';
import {
  computePosition,
  autoUpdate,
  offset,
  flip,
  shift,
  arrow,
  size,
  type Placement,
  type ReferenceElement,
} from '@floating-ui/dom';
import { OverlayController, transformOrigin, type OverlayControllerConfig } from './overlay.js';

// --- Constants ---

const STATIC_SIDE = { top: 'bottom', right: 'left', bottom: 'top', left: 'right' } as const;

// --- Controller ---

export interface PopoverControllerConfig extends OverlayControllerConfig {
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

/** Positions the panel with Floating UI. */
export class PopoverController extends OverlayController {
  private _config: PopoverControllerConfig;
  private _cleanupAutoUpdate?: () => void;
  private _handlers?: TriggerHandlers;
  private _triggerElement?: HTMLElement | null;
  private _currentPlacement = '';

  constructor(host: ReactiveControllerHost & HTMLElement, config: PopoverControllerConfig) {
    super(host, config);
    this._config = config;
  }

  override hostDisconnected() {
    super.hostDisconnected();
    this.removeTriggerListeners();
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
}
