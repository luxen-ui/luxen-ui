/** The inset properties an indicator's stylesheet transitions. */
const EDGES = ['left', 'right', 'top', 'bottom'] as const;

type Insets = Record<(typeof EDGES)[number], number>;

/** The insets as laid out, in pixels: during a slide, where the indicator is drawn. */
function insetsOf(indicator: HTMLElement): Insets {
  const style = getComputedStyle(indicator);
  return {
    left: parseFloat(style.left),
    right: parseFloat(style.right),
    top: parseFloat(style.top),
    bottom: parseFloat(style.bottom),
  };
}

const toKeyframe = (insets: Insets): Keyframe =>
  Object.fromEntries(EDGES.map((edge) => [edge, `${insets[edge]}px`]));

/** The entries of a computed list, whose functions hold commas too: `ease, linear(0, 1)`. */
const entriesOf = (list: string) => list.split(/,(?![^(]*\))/).map((entry) => entry.trim());

/**
 * The duration (ms) and easing the stylesheet gives the insets. A page may add
 * transitions of its own to the indicator: each property then has its entry, in
 * lists that repeat when they are too short, and the last match applies.
 */
function transitionOf(style: CSSStyleDeclaration): { duration: number; easing: string } {
  const properties = entriesOf(style.transitionProperty);
  const durations = entriesOf(style.transitionDuration);
  const easings = entriesOf(style.transitionTimingFunction);
  let index = properties.length - 1;
  while (index >= 0 && !/^(all|inset.*|left|right|top|bottom)$/.test(properties[index])) index--;
  if (index < 0) return { duration: 0, easing: 'linear' };
  return {
    duration: parseFloat(durations[index % durations.length]) * 1000,
    easing: easings[index % easings.length],
  };
}

/** Whether the browser slides the indicator by itself, with the CSS transition. */
function slidesNatively(indicator: HTMLElement): boolean {
  return indicator
    .getAnimations()
    .some(
      (animation) =>
        animation instanceof CSSTransition &&
        EDGES.some((edge) => edge === animation.transitionProperty),
    );
}

/**
 * Slides an indicator to the selected item (tabs, tab nav, segmented control)
 * in the browsers that place it with `anchor()` but do not animate it: Firefox.
 * https://bugzilla.mozilla.org/show_bug.cgi?id=1924226
 *
 * The stylesheet stays in charge: it places the indicator and declares the
 * transition, whose duration and easing are read from there. Nothing plays when
 * the browser runs that transition, or when there is none (reduced motion).
 *
 * To delete, with its three callers' `_slide`, once Firefox animates `anchor()`:
 * https://github.com/luxen-ui/luxen-ui/issues/416
 *
 * ```ts
 * private _slide = new IndicatorSlide();
 *
 * // right after the selection is written to the DOM, before the next paint:
 * this._slide.follow(indicator, selectedItem);
 * ```
 */
export class IndicatorSlide {
  private _item: Element | null = null;
  private _animation: Animation | null = null;

  /** The indicator is now anchored to `item`: slide it from the former one. */
  follow(indicator: HTMLElement, item: Element | null) {
    const former = this._item;
    if (item === former) return;
    this._item = item;

    // A slide still running: the next one starts from where it is drawn.
    const drawn = this._animation?.playState === 'running' ? insetsOf(indicator) : null;
    this._animation?.cancel();
    this._animation = null;

    // No former item, or one of the two not displayed: nothing to slide between.
    if (!item?.getClientRects().length || !former?.getClientRects().length) return;
    const style = getComputedStyle(indicator);
    const { duration, easing } = transitionOf(style);
    if (!duration || style.display === 'none') return;

    // Reading the insets lays the page out, which starts a native transition.
    const to = insetsOf(indicator);
    if (slidesNatively(indicator)) return;

    // The indicator already left the former item. Its insets there are the new
    // ones, moved by what separates the two items. That distance is read on
    // screen, where a scaled ancestor shrinks or grows it; the insets are not.
    const a = former.getBoundingClientRect();
    const b = item.getBoundingClientRect();
    const box = indicator.getBoundingClientRect();
    const scaleX = box.width / parseFloat(style.width) || 1;
    const scaleY = box.height / parseFloat(style.height) || 1;
    const from = drawn ?? {
      left: to.left + (a.left - b.left) / scaleX,
      right: to.right + (b.right - a.right) / scaleX,
      top: to.top + (a.top - b.top) / scaleY,
      bottom: to.bottom + (b.bottom - a.bottom) / scaleY,
    };
    this._animation = indicator.animate([toKeyframe(from), toKeyframe(to)], { duration, easing });
  }
}
