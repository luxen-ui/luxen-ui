import type { ReactiveController, ReactiveControllerHost } from 'lit';

/**
 * Whether the browser implements the HTML `focusgroup` attribute. When it does,
 * the browser moves focus between a group's items (arrow keys, Home/End, one
 * Tab stop); otherwise the element runs its own roving tabindex. Once
 * `focusgroup` is Baseline, every branch on this flag can lose its fallback.
 * Guarded for server rendering, where `HTMLElement` does not exist.
 */
export const supportsFocusgroup =
  typeof HTMLElement !== 'undefined' && 'focusGroup' in HTMLElement.prototype;

/** Keys the browser's focusgroup may move focus with. */
const NAVIGATION_KEYS = new Set(['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp', 'Home', 'End']);

export interface FocusgroupOptions<T extends HTMLElement> {
  /** The group's items, in order. */
  items: () => T[];
  /** Whether `item` is the selected one: the group's entry point. */
  isActive: (item: T) => boolean;
  /** Whether `item` cannot be selected: never focused by the arrow keys. */
  isDisabled: (item: T) => boolean;
  /** Whether the whole group is disabled: no Tab stop at all. */
  isGroupDisabled?: () => boolean;
  /** Native path only: a navigation key moved focus to `item`. */
  onNavigate: (item: T) => void;
}

/**
 * Single-select group navigation (tabs, segmented control) through the
 * browser's `focusgroup` where supported, a roving tabindex elsewhere.
 *
 * The element keeps its own fallback key handling; this controller owns what
 * both paths share: the Tab stop (`syncTabStops`), the `focusgroup` attribute
 * (`attach`), and "selection follows focus" on the native path. The browser
 * moves focus after the keydown listeners return, so `willMove` raises a flag
 * that the following `focusin` reads: focus moved by a script (`focus()`) does
 * not select.
 *
 * ```ts
 * private _focusgroup = new FocusgroupController(this, {
 *   items: () => this._tabs,
 *   isActive: (tab) => tab.getAttribute('aria-selected') === 'true',
 *   isDisabled: (tab) => this._isDisabled(tab),
 *   onNavigate: (tab) => this._selectTab(this._tabs.indexOf(tab)),
 * });
 *
 * // setup: this._focusgroup.attach(this._tablistEl, 'tablist');
 * // keydown: if (this._focusgroup.willMove(e)) return;
 * ```
 */
export class FocusgroupController<T extends HTMLElement> implements ReactiveController {
  private _target: HTMLElement | null = null;
  private _moving = false;

  constructor(
    host: ReactiveControllerHost,
    private _options: FocusgroupOptions<T>,
  ) {
    host.addController(this);
  }

  hostDisconnected() {
    this.detach();
  }

  /**
   * Make `target` the group container: native path only, it takes
   * `focusgroup="<behavior> nomemory"` and starts listening for focus.
   * `nomemory`: Tab enters on the selected item (`focusgroupstart`), not on the
   * last focused one, which a programmatic selection leaves behind. Call again
   * to change `behavior` (e.g. `tablist block` for a vertical tablist).
   */
  attach(target: HTMLElement, behavior: string) {
    if (!supportsFocusgroup) return;
    if (target !== this._target) {
      this.detach();
      this._target = target;
      target.addEventListener('focusin', this._onFocusIn);
    }
    target.setAttribute('focusgroup', `${behavior} nomemory`);
  }

  /** Stop listening on the container. Its attribute stays with its markup. */
  detach() {
    this._target?.removeEventListener('focusin', this._onFocusIn);
    this._target = null;
  }

  /**
   * Call from the element's keydown handler, before its own key handling.
   * Returns `true` when the browser will move focus for this key: the element
   * must then leave the key alone. The flag is dropped on the next task, so a
   * key that moves nothing (the cross axis, a lone item) cannot leak it.
   *
   * The browser moves focus only for a real key press (`isTrusted`) without a
   * modifier, per the spec: a keydown dispatched by a script (a test, a
   * keyboard-shortcut library) or Shift/Ctrl/Alt/Meta + arrow returns `false`,
   * so the element's own handling answers it as in every other browser.
   */
  willMove(e: KeyboardEvent): boolean {
    if (!supportsFocusgroup || !NAVIGATION_KEYS.has(e.key)) return false;
    if (!e.isTrusted || e.shiftKey || e.ctrlKey || e.altKey || e.metaKey) return false;
    this._moving = true;
    setTimeout(() => (this._moving = false), 0);
    return true;
  }

  /**
   * Give the group one Tab stop, on the selected item, and none while the whole
   * group is disabled. Natively, `focusgroupstart` marks the entry point and
   * `tabindex="-1"` keeps a disabled item out of arrow-key reach (the browser
   * stops on an `aria-disabled` button otherwise). Elsewhere, a roving tabindex
   * does both. Call after every selection or disabled-state change.
   */
  syncTabStops() {
    const { items, isActive, isDisabled, isGroupDisabled } = this._options;
    const groupDisabled = isGroupDisabled?.() ?? false;
    for (const item of items()) {
      const active = isActive(item);
      if (supportsFocusgroup) {
        if (groupDisabled || isDisabled(item)) item.setAttribute('tabindex', '-1');
        else item.removeAttribute('tabindex');
        item.toggleAttribute('focusgroupstart', active);
      } else {
        item.setAttribute('tabindex', active && !groupDisabled ? '0' : '-1');
      }
    }
  }

  private _onFocusIn = (e: FocusEvent) => {
    if (!this._moving) return;
    this._moving = false;
    const item = e.target as T;
    if (!this._options.items().includes(item) || this._options.isDisabled(item)) return;
    this._options.onNavigate(item);
  };
}
