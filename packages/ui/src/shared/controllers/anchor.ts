import type { ReactiveControllerHost } from 'lit';
import type { Placement } from '../placement.js';
import { OverlayController, transformOrigin, type OverlayControllerConfig } from './overlay.js';

/** Smallest gap between the arrow and the corners of the panel, in pixels. */
const ARROW_PADDING = 8;

/** Past this many pixels, the browser and the page disagree on where the trigger is. */
const TOLERANCE = 1;
const FALLBACKS = 'position-try-fallbacks';

/**
 * `getFloatingElement`, the arrow and the stand-in are siblings, alone in an
 * element with `display: contents`, the positioner (see `_matchDirection`).
 */
export interface AnchorControllerConfig extends OverlayControllerConfig {
  /** The arrow: a `popover="manual"` of its own, next to the panel. */
  getArrowElement: () => HTMLElement | null;
  /** The stand-in for the trigger: an empty `popover="manual"`, next to the panel. */
  getStandInElement: () => HTMLElement | null;
}

export interface AnchorOptions {
  placement: Placement;
  distance: number;
}

/**
 * Positions the panel with CSS anchor positioning: the browser places it, flips
 * it and makes it follow its trigger. The rules are in the element's stylesheet
 * (`position-area`, `position-try-fallbacks`); this controller opens the parts
 * with the trigger as their anchor (`showPopover({ source })`, the only link
 * that crosses the shadow root) and covers what CSS can't do:
 *
 * - an anchor the browser misplaces or refuses (see `_anchorFor`);
 * - hiding the panel with its trigger, which `position-visibility` does not do
 *   for a `source` anchor in Firefox 162;
 * - a right-to-left block in a left-to-right page (see `_matchDirection`);
 * - a panel that has room neither on the left nor on the right;
 * - drawing the arrow on the side the panel is on, and within a panel that is
 *   shorter than its trigger. Only Chromium tells CSS about a flip
 *   (`@container anchored()`);
 * - going back to the wanted side after a flip (see `_goBack`).
 */
export class AnchorController extends OverlayController {
  private _config: AnchorControllerConfig;
  private _options?: AnchorOptions;
  /** The trigger the parts are open on. */
  private _trigger: Element | null = null;
  private _arrow: HTMLElement | null = null;
  private _frame = 0;
  private _visibility?: IntersectionObserver;
  /** Drawn over the trigger, when the browser can't use the trigger itself. */
  private _standIn: HTMLElement | null = null;
  /** What `_fitArrow` last wrote. */
  private _fit = '';
  /** Text direction of the panel, which tells the start of an aligned one. */
  private _rtl = false;
  /** Where `_goBack` last tried, so that a refusal is not asked again on every frame. */
  private _tried = '';

  constructor(host: ReactiveControllerHost & HTMLElement, config: AnchorControllerConfig) {
    super(host, config);
    this._config = config;
  }

  /** True while the trigger is scrolled out of view, and the panel hidden with it. */
  referenceHidden = false;

  get currentPlacement() {
    const placement = this._options?.placement ?? '';
    const panel = this._config.getFloatingElement();
    if (!panel || !this._trigger) return placement;
    const [side, align] = placement.split('-');
    const box = panel.getBoundingClientRect();
    const ref = this._trigger.getBoundingClientRect();
    const before =
      side === 'top' || side === 'bottom'
        ? box.top + box.bottom < ref.top + ref.bottom
        : box.left + box.right < ref.left + ref.right;
    const actual =
      side === 'top' || side === 'bottom' ? (before ? 'top' : 'bottom') : before ? 'left' : 'right';
    return align ? `${actual}-${align}` : actual;
  }

  /**
   * Show the panel on its trigger, or move an open one there. Synchronous: the
   * panel is in place when this returns. False when there is no trigger.
   */
  place(options: AnchorOptions): boolean {
    const trigger = this._config.getTriggerElement();
    const panel = this._config.getFloatingElement();
    if (!trigger || !panel?.isConnected) return false;
    const arrow = this._config.getArrowElement();

    // A hide still running holds the panel at another scale, which would skew
    // every measure below.
    for (const part of [panel, arrow]) part?.getAnimations().forEach((a) => a.cancel());

    this.stopPositioning();
    this._options = options;
    this._trigger = trigger;
    this._arrow = arrow;
    this._setHidden(false);
    this._fit = '';
    this._setPlacement(options.placement);
    this._matchDirection(panel);
    for (const part of [panel, arrow]) {
      part?.style.setProperty('--_distance', `${options.distance}px`);
      part?.style.removeProperty(FALLBACKS);
    }

    // An open popover keeps the anchor it was opened with: close, then open
    // again on the new one. Nothing is painted in between. The arrow goes last,
    // over the shadow of the panel.
    this._close();
    const anchor = this._anchorFor(trigger);
    panel.showPopover({ source: anchor });
    arrow?.showPopover({ source: anchor });

    if (/^(left|right)/.test(options.placement) && !this._fitsBeside(trigger, panel)) {
      this._setPlacement('top');
    }
    this._fitArrow();
    this._setOrigin();
    this._watch(trigger);
    return true;
  }

  /** Close the panel and its arrow. */
  close() {
    this.stopPositioning();
    this._close();
    this._trigger = null;
  }

  private _close() {
    for (const part of [
      this._config.getFloatingElement(),
      this._config.getArrowElement(),
      this._config.getStandInElement(),
    ]) {
      if (part?.matches(':popover-open')) part.hidePopover();
    }
  }

  stopPositioning() {
    cancelAnimationFrame(this._frame);
    this._frame = 0;
    this._visibility?.disconnect();
    this._tried = '';
  }

  /** The stylesheet places the parts by this attribute. */
  private _setPlacement(placement: Placement) {
    this._options = { ...this._options!, placement };
    for (const part of [this._config.getFloatingElement(), this._arrow]) {
      if (part) part.dataset.placement = placement;
    }
  }

  /** On a phone, a text is often wider than what is left on each side of its trigger. */
  private _fitsBeside(trigger: Element, panel: HTMLElement): boolean {
    const { left, right } = trigger.getBoundingClientRect();
    const room = Math.max(left, document.documentElement.clientWidth - right);
    return panel.offsetWidth + this._options!.distance <= room;
  }

  /**
   * Firefox 162 misplaces a popover whose parent has not the direction of the
   * page. Give the positioner that direction, and the panel its own back. The
   * positioner needs a box for this, which it only has in that case: a panel drawn
   * in flow by the page stays in flow.
   */
  private _matchDirection(panel: HTMLElement) {
    const positioner = panel.parentElement!;
    const page = getComputedStyle(document.documentElement).direction;
    const own = getComputedStyle(this._host).direction;
    const same = page === own;
    this._rtl = own === 'rtl';
    Object.assign(positioner.style, {
      display: same ? '' : 'block',
      position: same ? '' : 'fixed',
      direction: same ? '' : page,
    });
    panel.style.direction = same ? '' : own;
  }

  /**
   * The trigger, or the stand-in drawn over it when the browser can't use the
   * trigger as it is:
   *
   * - Firefox ignores the transforms of an anchor and of its ancestors, and
   *   puts the panel where the trigger would be without them. No `@supports`
   *   tells: the stand-in is laid over the anchor in CSS, then compared with
   *   the trigger.
   * - `source` takes an `HTMLElement` only, and a trigger can be an SVG shape.
   */
  private _anchorFor(trigger: Element): HTMLElement {
    const standIn = this._config.getStandInElement()!;
    standIn.removeAttribute('style');
    this._standIn = null;
    if (trigger instanceof HTMLElement) {
      standIn.showPopover({ source: trigger });
      const seen = standIn.getBoundingClientRect();
      const real = trigger.getBoundingClientRect();
      const same = (['left', 'top', 'right', 'bottom'] as const).every(
        (side) => Math.abs(seen[side] - real[side]) <= TOLERANCE,
      );
      if (same) {
        standIn.hidePopover();
        return trigger;
      }
    } else {
      standIn.showPopover();
    }
    this._standIn = standIn;
    this._pinStandIn();
    return standIn;
  }

  private _pinStandIn() {
    if (!this._standIn || !this._trigger) return;
    const { left, top, width, height } = this._trigger.getBoundingClientRect();
    Object.assign(this._standIn.style, {
      left: `${left}px`,
      top: `${top}px`,
      width: `${width}px`,
      height: `${height}px`,
    });
  }

  /**
   * The arrow is centered on the trigger and as long as the panel, so that both
   * flip together. Give it that length and the side to draw its tip on, and
   * bring it back over the panel when the middle of the trigger is past its end.
   */
  private _fitArrow() {
    const arrow = this._arrow;
    const panel = this._config.getFloatingElement();
    if (!arrow || !panel || !this._trigger || !this._options) return;
    const vertical = /^(top|bottom)/.test(this._options.placement);
    // Not `offsetHeight`, which is rounded: the panel and the arrow would then sit
    // on different fractions of a pixel, and be painted a pixel apart.
    const size = getComputedStyle(panel);
    const length = parseFloat(vertical ? size.height : size.width);
    const side = this.currentPlacement.split('-')[0];
    const box = panel.getBoundingClientRect();
    const ref = this._trigger.getBoundingClientRect();
    const [start, end, middle, half] = vertical
      ? [box.left, box.right, (ref.left + ref.right) / 2, arrow.offsetWidth / 2]
      : [box.top, box.bottom, (ref.top + ref.bottom) / 2, arrow.offsetHeight / 2];
    const inset = Math.min(ARROW_PADDING + half, (end - start) / 2);
    const nudge = Math.min(Math.max(middle, start + inset), end - inset) - middle;
    // Read on every frame, written only on a change.
    const fit = [length, side, nudge.toFixed(1)].join();
    if (fit === this._fit) return;
    this._fit = fit;
    arrow.style.setProperty('--_length', `${length}px`);
    arrow.dataset.side = side;
    arrow.style.translate = vertical ? `${nudge}px 0` : `0 ${nudge}px`;
  }

  /** The show and hide animations grow both parts from the same point, by the trigger. */
  private _setOrigin() {
    const panel = this._config.getFloatingElement();
    if (!panel || !this._trigger) return;
    const box = panel.getBoundingClientRect();
    const origin = transformOrigin(
      this.currentPlacement.split('-')[0],
      this._trigger.getBoundingClientRect(),
      box,
    );
    panel.style.transformOrigin = origin;
    if (!this._arrow) return;
    const [x, y] = origin.split(' ').map(parseFloat);
    const arrow = this._arrow.getBoundingClientRect();
    this._arrow.style.transformOrigin = `${box.left + x - arrow.left}px ${box.top + y - arrow.top}px`;
  }

  /**
   * Follow the trigger while the panel is open. A scroll, a resize, a longer
   * text or content removed above can each flip the panel, and no event covers
   * them all: check on every frame.
   */
  private _watch(trigger: Element) {
    this._visibility = new IntersectionObserver((entries) => {
      this._setHidden(!entries[entries.length - 1].isIntersecting);
    });
    this._visibility.observe(trigger);
    const check = () => {
      this._pinStandIn();
      this._goBack();
      this._fitArrow();
      this._frame = requestAnimationFrame(check);
    };
    this._frame = requestAnimationFrame(check);
  }

  /**
   * The browser keeps the side it flipped to for as long as the panel fits there,
   * even with room again on the wanted one. It forgets that side when the list of
   * fallbacks changes: `_forgetFlip` swaps it for another that means the same.
   */
  private _goBack() {
    if (!this._canGoBack()) {
      this._tried = '';
      return;
    }
    const { left, top } = this._trigger!.getBoundingClientRect();
    const at = [left, top, window.innerWidth, window.innerHeight].join();
    if (at === this._tried) return;
    this._tried = at;
    this._forgetFlip();
  }

  /** True when the panel is off its wanted place and would fit there whole. */
  private _canGoBack(): boolean {
    const panel = this._config.getFloatingElement();
    if (!panel || !this._trigger || !this._options) return false;
    const { placement, distance } = this._options;
    const [side, align] = placement.split('-');
    const ref = this._trigger.getBoundingClientRect();
    const box = panel.getBoundingClientRect();
    const { clientWidth, clientHeight } = document.documentElement;
    const vertical = side === 'top' || side === 'bottom';
    const room = {
      top: ref.top,
      bottom: clientHeight - ref.bottom,
      left: ref.left,
      right: clientWidth - ref.right,
    }[side]!;
    // An animation scales the box, not the offset sizes.
    if ((vertical ? panel.offsetHeight : panel.offsetWidth) + distance > room) return false;

    let off = this.currentPlacement.split('-')[0] !== side;
    if (align) {
      // Which edges of the trigger and of the panel line up.
      const first = (align === 'start') !== (vertical && this._rtl);
      const [start, end] = vertical ? (['left', 'right'] as const) : (['top', 'bottom'] as const);
      const size = vertical ? panel.offsetWidth : panel.offsetHeight;
      const fits = first
        ? ref[start] >= 0 && ref[start] + size <= (vertical ? clientWidth : clientHeight)
        : ref[end] - size >= 0 && ref[end] <= (vertical ? clientWidth : clientHeight);
      if (!fits) return false;
      const edge = first ? start : end;
      off ||= Math.abs(box[edge] - ref[edge]) > TOLERANCE;
    }
    // The show animation stays on the panel once finished (`fill: 'forwards'`).
    return off && !panel.getAnimations().some((a) => a.playState === 'running');
  }

  /**
   * Switch between the list of the stylesheet and the same one with its last
   * fallback twice. Never a shorter list: Chromium 159 then crashes the tab, now
   * and then, as if it looked up the fallback in use by its old position.
   */
  private _forgetFlip() {
    for (const part of [this._config.getFloatingElement(), this._arrow]) {
      if (!part) continue;
      const swapped = part.style.getPropertyValue(FALLBACKS) !== '';
      const list = swapped ? '' : getComputedStyle(part).getPropertyValue(FALLBACKS);
      part.style.setProperty(FALLBACKS, list && `${list}, ${list.split(',').pop()}`);
    }
  }

  private _setHidden(hidden: boolean) {
    this.referenceHidden = hidden;
    const visibility = hidden ? 'hidden' : '';
    for (const part of [this._config.getFloatingElement(), this._config.getArrowElement()]) {
      if (part) part.style.visibility = visibility;
    }
  }
}
