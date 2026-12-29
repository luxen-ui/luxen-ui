const DURATION = 200;
const EASING = 'cubic-bezier(0.2, 0, 0, 1)';

/**
 * Makes the items of a list glide to their new place when one is added, removed
 * or moved, instead of jumping there (toasts, picked files, tags of a select,
 * columns of a data table).
 *
 * Every node must be the same before and after: in a Lit template, render the
 * list with `repeat()` and a key. A removed item disappears at once, and an added
 * one shows in place. Nothing moves under `prefers-reduced-motion: reduce`.
 *
 * ```ts
 * private _moves = new MoveAnimation();
 *
 * protected override update(changed: PropertyValues<this>) {
 *   this._moves.capture(this.renderRoot.querySelectorAll<HTMLElement>('li'));
 *   super.update(changed);
 *   this._moves.play();
 * }
 * ```
 *
 * Both calls lay the page out: make them only for an update that can move items.
 * To focus an item of the list, call `focusInPlace()` before `play()`.
 */
export class MoveAnimation {
  private _from = new Map<HTMLElement, DOMRect>();
  private _running = new WeakMap<HTMLElement, Animation>();

  /** Reads where the items are drawn, right before the change. */
  capture(items: Iterable<HTMLElement>) {
    this._from.clear();
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    // An item still gliding is read where it is on screen: it leaves from there.
    for (const item of items) this._from.set(item, item.getBoundingClientRect());
  }

  /** Right after the change, before the next paint: glides each captured item to its new place. */
  play() {
    const items = [...this._from.keys()].filter((item) => item.isConnected);
    for (const item of items) this._running.get(item)?.cancel();
    // All read, then all animated: one layout, whatever the number of items.
    const places = items.map((item) => item.getBoundingClientRect());
    items.forEach((item, i) => {
      const from = this._from.get(item)!;
      const x = from.left - places[i].left;
      const y = from.top - places[i].top;
      if (Math.abs(x) < 1 && Math.abs(y) < 1) return;
      this._running.set(
        item,
        // `transform`, not `translate`: a toast coming in has a transition on the
        // latter, which Chromium drops under a script's animation. Added to the
        // item's own `transform`, such as the one of a toast being swiped.
        item.animate(
          [{ transform: `translate(${x}px, ${y}px)` }, { transform: 'translate(0, 0)' }],
          {
            duration: DURATION,
            easing: EASING,
            composite: 'add',
          },
        ),
      );
    });
    this._from.clear();
  }
}

/**
 * Focuses a control in an item that is about to glide, and scrolls to its new
 * place if that is out of view. A plain `focus()` scrolls to where the item is
 * drawn: its former place, once the glide has started. WebKit does so later, even
 * for a `focus()` made before.
 *
 * Use it too in a panel about to play its show animation, for the same reason.
 */
export function focusInPlace(control: HTMLElement) {
  control.focus({ preventScroll: true });
  control.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}
