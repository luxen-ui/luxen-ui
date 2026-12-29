import type { ReactiveControllerHost } from 'lit';
import type { Placement } from '../placement.js';
import { OverlayController, reducedMotion, type OverlayControllerConfig } from './overlay.js';

/** Smallest distance between the tip of the panel and the ends of its edge, in pixels. */
const TIP_INSET = 10;

/** Past this many pixels, the browser and the page disagree on where the trigger is. */
const TOLERANCE = 1;
const FALLBACKS = 'position-try-fallbacks';

/** Fast at the start, then settling: slower than the ease-out of the other overlays, whose
    travel would be over before the panel is opaque enough to see it. */
const GLIDE = 'cubic-bezier(0.2, 0.8, 0.2, 1)';

/** How far the panel comes from, towards its trigger, in pixels. It leaves by half of it. */
const TRAVEL = 4;
const SCALE = 0.97;

/** What the show and hide animations change. */
interface Look {
  opacity: string;
  scale: string;
  translate: string;
}

/**
 * `getFloatingElement` and the stand-in are siblings, alone in an element with
 * `display: contents`, the positioner (see `_matchDirection`).
 */
export interface AnchorControllerConfig extends OverlayControllerConfig {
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
 * (`position-area`, `position-try-fallbacks`); this controller opens the panel
 * with the trigger as its anchor (`showPopover({ source })`, the only link
 * that crosses the shadow root) and covers what CSS can't do:
 *
 * - an anchor the browser misplaces or refuses (see `_anchorFor`);
 * - hiding the panel with its trigger, which `position-visibility` does not do
 *   for a `source` anchor in Firefox 162;
 * - a right-to-left block in a left-to-right page (see `_matchDirection`);
 * - a panel that has room neither on the left nor on the right;
 * - telling the stylesheet where to draw the tip: on which side, and how far along
 *   the edge. A shape takes no `anchor()`, and only Chromium tells CSS about a flip
 *   (`@container anchored()`);
 * - going back to the wanted side after a flip (see `_goBack`).
 */
export class AnchorController extends OverlayController {
  private _config: AnchorControllerConfig;
  private _options?: AnchorOptions;
  /** The trigger the panel is open on. */
  private _trigger: Element | null = null;
  private _frame = 0;
  private _visibility?: IntersectionObserver;
  /** Drawn over the trigger, when the browser can't use the trigger itself. */
  private _standIn: HTMLElement | null = null;
  /** What `_fitTip` last wrote. */
  private _fit = '';
  /** Where a hide was when `place()` cut it, for the show to start from. */
  private _cut: Look | null = null;
  private _hiding: Animation | null = null;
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

    // A hide still running holds the panel at another scale, which would skew
    // every measure below.
    this._cut = panel.getAnimations().length ? this._look(panel) : null;
    panel.getAnimations().forEach((a) => a.cancel());

    this.stopPositioning();
    this._options = options;
    this._trigger = trigger;
    this._setHidden(false);
    this._fit = '';
    this._setPlacement(options.placement);
    this._matchDirection(panel);
    panel.style.setProperty('--_distance', `${options.distance}px`);
    panel.style.removeProperty(FALLBACKS);

    // An open popover keeps the anchor it was opened with: close, then open
    // again on the new one. Nothing is painted in between.
    this._close();
    panel.showPopover({ source: this._anchorFor(trigger) });

    if (/^(left|right)/.test(options.placement) && !this._fitsBeside(trigger, panel)) {
      this._setPlacement('top');
    }
    this._fitTip();
    this._watch(trigger);
    return true;
  }

  /** Close the panel. */
  close() {
    this.stopPositioning();
    this._close();
    // Closed, it no longer needs the hide to hold it transparent: a page may draw
    // it in flow later.
    this._config
      .getFloatingElement()
      ?.getAnimations()
      .forEach((a) => a.cancel());
    this._trigger = null;
  }

  // --- Animation ---

  private _look(panel: HTMLElement): Look {
    const { opacity, scale, translate } = getComputedStyle(panel);
    return { opacity, scale, translate };
  }

  /** The panel out of sight, `travel` pixels closer to its trigger. */
  private _away(travel: number): Look {
    const side = this.currentPlacement.split('-')[0];
    const translate = {
      top: `0 ${travel}px`,
      bottom: `0 ${-travel}px`,
      left: `${travel}px 0`,
      right: `${-travel}px 0`,
    }[side]!;
    return { opacity: '0', scale: `${SCALE}`, translate };
  }

  /**
   * Fade the panel in as it glides out of its trigger, or from where a hide was cut.
   * `instant` shows it at once, unless it is still on screen. Nothing is left on the
   * panel at the end: at rest, a `scale` or a `translate` would make it the containing
   * block of a `position: fixed` content.
   */
  playShow({ instant = false } = {}) {
    const panel = this._config.getFloatingElement();
    const cut = this._cut;
    this._cut = null;
    if (!panel || (instant && !cut)) return;
    const from = cut ?? this._away(TRAVEL);
    const duration = this.durationOf('--show-duration');
    // Opaque before it has settled, or the end of the glide would be lost in the fade.
    panel.animate([{ opacity: from.opacity }, { opacity: 1 }], {
      duration: (duration * 2) / 3,
      easing: 'ease-out',
    });
    if (reducedMotion?.matches) return;
    panel.animate(
      [
        { scale: from.scale, translate: from.translate },
        { scale: 1, translate: '0 0' },
      ],
      { duration, easing: GLIDE },
    );
  }

  /**
   * Fade the panel out from where it is, a show still running included. Resolves
   * `false` when a show took over before the end: the panel is then theirs.
   */
  async playHide({ instant = false } = {}): Promise<boolean> {
    const panel = this._config.getFloatingElement();
    if (!panel) return false;
    const { opacity, scale, translate } = this._look(panel);
    const away = this._away(TRAVEL / 2);
    panel.getAnimations().forEach((a) => a.cancel());
    const still = reducedMotion?.matches;
    const animation = panel.animate(
      still ? [{ opacity }, { opacity: 0 }] : [{ opacity, scale, translate }, { ...away }],
      {
        duration: instant ? 0 : this.durationOf('--hide-duration'),
        easing: 'ease-out',
        fill: 'forwards',
      },
    );
    this._hiding = animation;
    return animation.finished.then(
      () => true,
      () => false,
    );
  }

  /** End a hide still running. */
  finishHide() {
    if (this._hiding?.playState === 'running') this._hiding.finish();
  }

  private _close() {
    for (const part of [this._config.getFloatingElement(), this._config.getStandInElement()]) {
      if (part?.matches(':popover-open')) part.hidePopover();
    }
  }

  stopPositioning() {
    cancelAnimationFrame(this._frame);
    this._frame = 0;
    this._visibility?.disconnect();
    this._tried = '';
  }

  /** The stylesheet places the panel by this attribute. */
  private _setPlacement(placement: Placement) {
    this._options = { ...this._options!, placement };
    const panel = this._config.getFloatingElement();
    if (panel) panel.dataset.placement = placement;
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
   * The tip points at the middle of the trigger, wherever the browser put the panel.
   * Tell the stylesheet which side it is on, and its distance to both ends of the
   * edge. Past an end, or close to it, the tip stops where the corner still holds.
   */
  private _fitTip() {
    const panel = this._config.getFloatingElement();
    if (!panel || !this._trigger || !this._options) return;
    const vertical = /^(top|bottom)/.test(this._options.placement);
    // Not `offsetWidth`, which is rounded.
    const { width, height } = getComputedStyle(panel);
    const [w, h] = [parseFloat(width), parseFloat(height)];
    const size = vertical ? w : h;
    const box = panel.getBoundingClientRect();
    const ref = this._trigger.getBoundingClientRect();
    const [from, drawn, middle] = vertical
      ? [box.left, box.width, (ref.left + ref.right) / 2]
      : [box.top, box.height, (ref.top + ref.bottom) / 2];
    // The show and hide animations scale the box, not its size.
    const at = drawn ? ((middle - from) * size) / drawn : size / 2;
    const inset = Math.min(TIP_INSET, size / 2);
    const start = Math.min(Math.max(at, inset), size - inset);
    const side = this.currentPlacement.split('-')[0];
    // Read on every frame, written only on a change.
    const fit = [side, w, h, start.toFixed(1)].join();
    if (fit === this._fit) return;
    this._fit = fit;
    panel.dataset.side = side;
    panel.style.setProperty('--_start', `${start.toFixed(1)}px`);
    panel.style.setProperty('--_end', `${(size - start).toFixed(1)}px`);
    panel.style.setProperty('--_half', `${Math.min(w, h) / 2}px`);
    // The show and hide animations grow the panel from its tip.
    const edge = side === 'top' || side === 'left' ? '100%' : '0';
    panel.style.transformOrigin = vertical ? `${start}px ${edge}` : `${edge} ${start}px`;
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
      this._fitTip();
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
    return off && !panel.getAnimations().some((a) => a.playState === 'running');
  }

  /**
   * Switch between the list of the stylesheet and the same one with its last
   * fallback twice. Never a shorter list: Chromium 159 then crashes the tab, now
   * and then, as if it looked up the fallback in use by its old position.
   */
  private _forgetFlip() {
    const panel = this._config.getFloatingElement();
    if (!panel) return;
    const swapped = panel.style.getPropertyValue(FALLBACKS) !== '';
    const list = swapped ? '' : getComputedStyle(panel).getPropertyValue(FALLBACKS);
    panel.style.setProperty(FALLBACKS, list && `${list}, ${list.split(',').pop()}`);
  }

  private _setHidden(hidden: boolean) {
    this.referenceHidden = hidden;
    const panel = this._config.getFloatingElement();
    if (panel) panel.style.visibility = hidden ? 'hidden' : '';
  }
}
