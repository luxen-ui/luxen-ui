import { property } from 'lit/decorators.js';
import { FocusgroupController } from '../../shared/controllers/focusgroup.js';
import { IndicatorSlide } from '../../shared/indicator-slide.js';
import { LuxenFormAssociatedElement } from '../../shared/luxen-form-associated-element.js';
import { cls } from '../../registry.js';
import { SegmentChangeEvent } from './events.js';
export { SegmentChangeEvent } from './events.js';

export type SegmentedControlSize = 'sm' | 'md' | 'lg' | 'xl';

/** Text a segment holds for screen readers only: it does not make the segment wider. */
const HIDDEN_TEXT_SELECTOR = () =>
  `svg, [hidden], .${cls('visually-hidden')}, .visually-hidden, .sr-only`;

/** What names a segment from inside, besides its text. */
const NAMING_CONTENT_SELECTOR = 'img[alt]:not([alt=""]), [aria-label], [aria-labelledby], [label]';

/** Whether `btn` holds text that shows on screen. */
function hasVisibleText(btn: HTMLButtonElement): boolean {
  const hidden = HIDDEN_TEXT_SELECTOR();
  const walker = document.createTreeWalker(btn, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (node.nodeValue?.trim() && !node.parentElement?.closest(hidden)) return true;
  }
  return false;
}

/** Write an attribute only when it changes: each write is a mutation record for whoever observes it. */
function setAttr(el: Element, name: string, value: string) {
  if (el.getAttribute(name) !== value) el.setAttribute(name, value);
}

interface SegmentedControlEventMap {
  change: SegmentChangeEvent;
}

/**
 * @summary Picks one of a few options and applies it immediately.
 *
 * A hybrid between a button group, radio buttons, and tabs: pick one
 * of a few closely related options or views, and the selection applies
 * immediately (radio-group semantics with a sliding pill).
 * Progressively enhances light-DOM `<button>`s so it works before JS runs.
 *
 * The immediate effect is the point — act on `change`. The control is
 * form-associated as well (`name` submits the selected `value`, reset restores
 * it), but a value the user confirms by submitting is better served by native
 * radios, which get keyboard, submission and validation from the platform.
 *
 * @example
 * Mark the initially-selected segment with `aria-checked="true"` (or set
 * `value` to its `value` attribute) so it is styled before the script upgrades
 * the element.
 * ```html
 * <l-segmented-control label="Metric" value="cost">
 *   <button value="volume">Volume</button>
 *   <button value="cost" aria-checked="true">Cost</button>
 * </l-segmented-control>
 * ```
 *
 * @event change - Fired when the user selects another segment, or when the selected one is removed or disabled and another takes over. Not fired when you set `value`. Not cancelable. Bubbles. Properties: `value: string`, `index: number`.
 *
 * @cssproperty [--indicator-color=var(--l-color-bg-surface)] - Background of the sliding pill behind the selected segment.
 * @cssproperty [--border-radius=var(--l-radius-lg)] - Corner radius of the track.
 *
 * @customElement l-segmented-control
 */
// oxlint-disable-next-line typescript/no-unsafe-declaration-merging -- typed addEventListener overloads merged below; no uninitialized properties.
export class SegmentedControl extends LuxenFormAssociatedElement {
  override createRenderRoot() {
    return this;
  }

  /** The segments, in order. Kept while disconnected, so a move in the DOM changes nothing. */
  private _buttons: HTMLButtonElement[] = [];
  /** The selected segment itself, not its index: segments added or removed around it do not move it. */
  private _active: HTMLButtonElement | null = null;
  private _value = '';
  /** A `value` set from outside and not selected yet: its segment may still be to come. */
  private _requested: string | null = null;
  /** The value of the selected segment when it was last selected. */
  private _selectedValue = '';
  /** Nobody chose the selected segment: neither `value`, nor the markup, nor the user. */
  private _defaulted = false;
  /** Segments whose `aria-disabled` only mirrors the control's own state. */
  private _mirroredDisabled = new WeakSet<HTMLButtonElement>();
  /** Segments whose `data-icon-only` was written here, not by the consumer. */
  private _markedIconOnly = new WeakSet<HTMLButtonElement>();
  /** Segments already reported as having no accessible name. */
  private _warned = new WeakSet<HTMLButtonElement>();
  private _mutationObserver: MutationObserver | null = null;
  /** Watches the width: shown later, or narrowed, the control may hide the selected segment. */
  private _resizeObserver: ResizeObserver | null = null;
  private _width = 0;
  /** The segment last scrolled into view, so that only a new one is. */
  private _revealed: HTMLButtonElement | null = null;
  /**
   * Arrow keys, Home/End and the single Tab stop: the browser's focusgroup
   * where supported (the element then selects the segment focus lands on), the
   * roving tabindex in `_onKeyDown` elsewhere.
   */
  private _focusgroup = new FocusgroupController<HTMLButtonElement>(this, {
    items: () => this._buttons,
    isActive: (btn) => btn === this._active,
    isDisabled: (btn) => this._isDisabled(btn),
    isGroupDisabled: () => this.disabled,
    onNavigate: (btn) => this._select(btn),
  });

  /** Slides the indicator where the browser does not (Firefox). */
  private _slide = new IndicatorSlide();

  /** Selected segment: the `value` of its button, or its index (from `0`) when it has none. */
  @property({ reflect: true })
  get value(): string {
    return this._value;
  }
  // Only for writes from outside: the element writes its own through `_writeValue`.
  // An accessor, because setting the current value again must still cancel an
  // earlier one that is waiting for its segment.
  set value(value: string) {
    const requested = String(value ?? '');
    const isCurrent = this._active !== null && requested === this._valueOf(this._active);
    this._requested = isCurrent ? null : requested;
    this._writeValue(requested);
  }

  /** Control height, aligned with buttons and form controls at the same size. */
  @property({ reflect: true })
  size: SegmentedControlSize = 'md';

  /** Accessible label announced for the group. Not displayed on screen. */
  @property({ reflect: true })
  label?: string;

  /** Stretch segments to fill the container width. */
  @property({ type: Boolean, reflect: true, attribute: 'full-width' })
  fullWidth = false;

  // --- Lifecycle ---

  override connectedCallback() {
    super.connectedCallback();
    this.addEventListener('click', this._onClick);
    this.addEventListener('keydown', this._onKeyDown);

    // The segments may not be there yet: not parsed when the element upgrades
    // mid-parse, or rendered later by a framework. Try now, then on each change.
    // A MutationObserver, not rAF: rAF is suspended in hidden documents. The
    // same observer wires segments added, removed or disabled afterwards: the
    // browser's focusgroup reaches any new button with the arrow keys, so one
    // left unwired would take focus without being selectable.
    this._sync();
    this._mutationObserver = new MutationObserver((records) => this._onMutation(records));
    this._mutationObserver.observe(this, {
      childList: true,
      characterData: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['disabled', 'aria-disabled', 'value'],
    });

    this._width = this.clientWidth;
    this._resizeObserver = new ResizeObserver(() => {
      if (this.clientWidth === this._width) return;
      this._width = this.clientWidth;
      this._revealActive();
    });
    this._resizeObserver.observe(this);
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this.removeEventListener('click', this._onClick);
    this.removeEventListener('keydown', this._onKeyDown);
    this._mutationObserver?.disconnect();
    this._mutationObserver = null;
    this._resizeObserver?.disconnect();
    this._resizeObserver = null;
  }

  override updated(changed: Map<string, unknown>) {
    if (changed.has('label')) {
      if (this.label) {
        this.setAttribute('aria-label', this.label);
      } else {
        this.removeAttribute('aria-label');
      }
    }
    if (!this._active) return;
    if (changed.has('value')) this._applyValue();
    if (changed.has('disabled')) this._applyDisabledState();
  }

  /** Follow a `value` set from outside. */
  private _applyValue() {
    if (this._requested !== null) {
      const btn = this._find(this._requested);
      if (btn && !this._isDisabled(btn)) {
        this._select(btn, false);
        return;
      }
      // A segment that cannot be selected is refused. One that does not exist
      // yet is waited for: it may be about to be rendered.
      if (btn || this._requested === '') this._requested = null;
    }
    // The selection stays put, and `value` must not claim a segment that was not
    // selected. Reverting here would schedule an update from within an update,
    // so defer it.
    queueMicrotask(() => this._syncValue());
  }

  // --- Form lifecycle ---

  override formResetCallback() {
    // Restoring `value` re-selects the default segment via `updated()`.
    this.value = this._defaultFormValue;
    super.formResetCallback();
  }

  override formStateRestoreCallback(state: string, mode: 'restore' | 'autocomplete') {
    this.value = state;
    super.formStateRestoreCallback(state, mode);
  }

  // --- Segments ---

  private _onMutation(records: MutationRecord[]) {
    // The host's own `value` and `disabled` are Lit's to follow.
    if (records.some((r) => r.type !== 'attributes' || r.target !== this)) this._sync();
  }

  /** Wire the segments as they are now, and settle which one is selected. */
  private _sync() {
    const buttons = Array.from(this.querySelectorAll('button'));
    // None yet, or none for a moment: keep the selection for when they are back.
    if (!buttons.length) return;
    const previous = this._buttons;
    const first = !previous.length;
    this._buttons = buttons;

    setAttr(this, 'role', 'radiogroup');
    // A box that scrolls is a Tab stop of its own in Firefox, on top of the
    // selected segment.
    if (!this.hasAttribute('tabindex')) this.setAttribute('tabindex', '-1');

    // A copied or server-rendered disabled control already carries the mirror on
    // every segment: it is not the consumer's own `aria-disabled`.
    if (
      first &&
      this.matches(':disabled') &&
      buttons.every((btn) => btn.getAttribute('aria-disabled') === 'true')
    ) {
      for (const btn of buttons) this._mirroredDisabled.add(btn);
    }

    for (const btn of buttons) {
      // Force type=button so a segment never submits the enclosing form.
      setAttr(btn, 'type', 'button');
      setAttr(btn, 'role', 'radio');
      this._syncIconOnly(btn);
    }

    const active = this._active;
    const hadFocus = active !== null && document.activeElement === active;
    const announce = this._resolveActive(previous);
    this._applyDisabledState();
    this._renderSelection();
    this._focusgroup.attach(this, 'radiogroup');
    // The value a form reset restores: the first one, until something else than
    // the default choice settles it.
    if (first || (this._defaulted && !this.hasInteracted)) {
      this._defaultFormValue = this._requested ?? this.value;
    }
    // A segment disabled while focused drops focus to the page: hand it to the
    // one that took over.
    if (hadFocus && this._active !== active && buttons.includes(active)) this._active?.focus();
    if (announce) this._announceChange();
  }

  /** A segment with no visible text is icon-only: square it, and ask for a name. */
  private _syncIconOnly(btn: HTMLButtonElement) {
    if (hasVisibleText(btn)) {
      if (this._markedIconOnly.delete(btn)) btn.removeAttribute('data-icon-only');
      return;
    }
    if (!btn.hasAttribute('data-icon-only')) {
      btn.setAttribute('data-icon-only', '');
      this._markedIconOnly.add(btn);
    }
    const named =
      btn.hasAttribute('aria-label') ||
      btn.hasAttribute('aria-labelledby') ||
      btn.hasAttribute('title') ||
      (btn.textContent ?? '').trim() !== '' ||
      btn.querySelector(NAMING_CONTENT_SELECTOR) !== null;
    if (named || this._warned.has(btn)) return;
    this._warned.add(btn);
    // eslint-disable-next-line no-console
    console.warn(
      `<${this.localName}>: icon-only segment #${this._buttons.indexOf(btn)} has no accessible name; add aria-label.`,
    );
  }

  /**
   * The pill, placed by the stylesheet with CSS anchor positioning. A real
   * element, not the `::before` that draws it before the script runs: Safari
   * drops the transition of an anchored pseudo-element some of the time.
   * https://bugs.webkit.org/show_bug.cgi?id=332060
   *
   * After the segments, never before: a framework hydrating server-rendered
   * markup pairs its nodes by position. A dropped one is put back by `_sync`.
   */
  private _ensureIndicator(): HTMLElement {
    const className = cls('segmented-control-indicator');
    const existing = this.querySelector<HTMLElement>(`:scope > .${className}`);
    if (existing) return existing;
    const indicator = document.createElement('span');
    indicator.className = className;
    indicator.setAttribute('aria-hidden', 'true');
    this.append(indicator);
    return indicator;
  }

  // --- Selection ---

  /** A segment's `value` attribute, or its index when it has none. */
  private _valueOf(btn: HTMLButtonElement): string {
    return btn.getAttribute('value') ?? String(this._buttons.indexOf(btn));
  }

  /** The index only names a segment without a `value`: "1" is never the second of 7, 30 and 90. */
  private _find(value: string): HTMLButtonElement | undefined {
    return this._buttons.find((btn) => this._valueOf(btn) === value);
  }

  private _select(btn: HTMLButtonElement, emitEvent = true) {
    if (this._isDisabled(btn)) return;
    // Whether this is an actual change: re-selecting the current segment must
    // not fire `change` again (matches native radio / `<select>`).
    const changed = btn !== this._active;
    this._active = btn;
    this._requested = null;
    this._defaulted = false;
    this._renderSelection();
    if (emitEvent && changed) {
      this.hasInteracted = true;
      this._announceChange();
    }
  }

  /** Write the selection to the DOM: segments, tab stops, `value`. */
  private _renderSelection() {
    for (const btn of this._buttons) setAttr(btn, 'aria-checked', String(btn === this._active));
    this._focusgroup.syncTabStops();
    this._syncValue();
    this._slide.follow(this._ensureIndicator(), this._active);
    if (this._active !== this._revealed) {
      this._revealed = this._active;
      this._revealActive();
    }
  }

  private _syncValue() {
    if (!this._active) return;
    this._selectedValue = this._valueOf(this._active);
    this._writeValue(this._selectedValue);
    this._syncFormValue(this._selectedValue);
  }

  private _writeValue(value: string) {
    const old = this._value;
    this._value = value;
    this.requestUpdate('value', old);
  }

  private _announceChange() {
    if (!this._active) return;
    this.dispatchEvent(new SegmentChangeEvent(this.value, this._buttons.indexOf(this._active)));
  }

  /** Scroll the control, and nothing else, so that the selected segment is in view. */
  private _revealActive() {
    if (!this._active || this.scrollWidth <= this.clientWidth) return;
    const box = this.getBoundingClientRect();
    const segment = this._active.getBoundingClientRect();
    if (segment.left < box.left) this.scrollLeft += segment.left - box.left;
    else if (segment.right > box.right) this.scrollLeft += segment.right - box.right;
  }

  /**
   * Decide which segment is selected after a change of the segments. Same rules
   * as `l-tabs` (`_resolveActive` in `tabs.ts`).
   *
   * @param previousButtons The segments before the change (none the first time).
   * @returns Whether the selection moved without anyone asking for it (the
   *   selected segment was removed or disabled), which `change` must report.
   */
  private _resolveActive(previousButtons: HTMLButtonElement[]): boolean {
    const buttons = this._buttons;
    const enabled = (btn: HTMLButtonElement) => !this._isDisabled(btn);
    const usable = (btn: HTMLButtonElement | undefined) => (btn && enabled(btn) ? btn : undefined);
    const isChecked = (btn: HTMLButtonElement) => btn.getAttribute('aria-checked') === 'true';

    // A `value` set from outside comes first. Without a segment of that name, it
    // keeps waiting; with a disabled one, it is refused.
    if (this._requested !== null) {
      const asked = this._find(this._requested);
      if (asked || this._requested === '') this._requested = null;
      if (usable(asked)) {
        this._active = asked!;
        this._defaulted = false;
        return false;
      }
    }

    // The first segment was only a default while the markup was still arriving:
    // one that comes later marked as selected takes over.
    if (this._defaulted) {
      const marked = buttons.find(
        (btn) => !previousButtons.includes(btn) && isChecked(btn) && enabled(btn),
      );
      if (marked) {
        this._active = marked;
        this._defaulted = false;
        return false;
      }
    }

    // A framework list without keys reuses its buttons: the selected one may now
    // be another segment, and the selected segment another button. Follow the name.
    let previous = this._active;
    const renamed =
      previous !== null &&
      previous.hasAttribute('value') &&
      previous.getAttribute('value') !== this._selectedValue;
    if (renamed) {
      const same = buttons.find((btn) => btn.getAttribute('value') === this._selectedValue);
      if (same) previous = this._active = same;
    }

    // The usual case: the selected segment is still there, wherever it now sits.
    if (previous && buttons.includes(previous) && enabled(previous)) {
      // Fewer segments and no more segment of that name: the button is another one.
      return (
        renamed &&
        buttons.length !== previousButtons.length &&
        previous.getAttribute('value') !== this._selectedValue
      );
    }

    // No segment in common with before: a first setup, or a framework that
    // rendered them all again. The selected value decides, then the markup.
    if (!previousButtons.some((btn) => buttons.includes(btn))) {
      const same = previous ? usable(this._find(this._selectedValue)) : undefined;
      const marked = buttons.find((btn) => isChecked(btn) && enabled(btn));
      // Every segment disabled: nothing is focusable, so any will do.
      this._active = same ?? marked ?? buttons.find(enabled) ?? buttons[0];
      if (!previous) this._defaulted = !marked;
      return previous !== null && !same;
    }

    // The selected segment was rendered again under the same name.
    const same = usable(buttons.find((btn) => btn.getAttribute('value') === this._selectedValue));
    if (same) {
      this._active = same;
      return false;
    }

    // It is gone or disabled: the nearest enabled segment takes over, the next
    // one first. Searched in the segments as they were, since others may be gone.
    const from = previous ? previousButtons.indexOf(previous) : -1;
    const candidate = (btn: HTMLButtonElement) => buttons.includes(btn) && enabled(btn);
    this._active =
      previousButtons.slice(from + 1).find(candidate) ??
      previousButtons.slice(0, Math.max(from, 0)).reverse().find(candidate) ??
      buttons.find(enabled) ??
      (previous && buttons.includes(previous) ? previous : buttons[0]);
    return this._active !== previous;
  }

  // --- Disabled state ---

  /**
   * Whether the segment itself is disabled. The mirror of the control's own
   * state does not count: a script may still set `value` on a disabled control.
   */
  private _isDisabled(btn: HTMLButtonElement): boolean {
    return (
      btn.disabled ||
      (btn.getAttribute('aria-disabled') === 'true' && !this._mirroredDisabled.has(btn))
    );
  }

  /** Reflect the host `disabled` state onto the segments (aria + tab order). */
  private _applyDisabledState() {
    for (const btn of this._buttons) {
      const marked = btn.getAttribute('aria-disabled') === 'true';
      if (this.disabled) {
        if (!marked) {
          this._mirroredDisabled.add(btn);
          btn.setAttribute('aria-disabled', 'true');
        }
      } else if (this._mirroredDisabled.delete(btn) && marked) {
        // Only the mirror: a segment the consumer disabled stays disabled.
        btn.removeAttribute('aria-disabled');
      }
    }
    this._focusgroup.syncTabStops();
  }

  // --- Event handlers ---

  // Space and Enter need no key handling: on a focused button, both click it.
  private _onClick = (e: Event) => {
    if (this.disabled) return;
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('button');
    if (!btn || !this._buttons.includes(btn) || this._isDisabled(btn)) return;
    this._select(btn);
    btn.focus();
  };

  // Typed `Event` (not `KeyboardEvent`): the listener is attached to `this`,
  // whose merged addEventListener overloads (see the interface below) fall back
  // to the platform `EventListener` signature for non-map events like `keydown`.
  private _onKeyDown = (e: Event) => {
    if (this.disabled) return;
    const ke = e as KeyboardEvent;
    // Alt, Ctrl and Meta with an arrow, Home or End belong to the browser (back,
    // top of the page…).
    if (ke.altKey || ke.ctrlKey || ke.metaKey) return;

    const current = this._buttons.indexOf(e.target as HTMLButtonElement);
    if (current < 0) return;

    // The browser's focusgroup moves focus itself; the controller selects.
    if (this._focusgroup.willMove(ke)) return;

    const rtl = getComputedStyle(this).direction === 'rtl';
    // The segments in the order the key goes through them, wrapping.
    const after = [...this._buttons.slice(current + 1), ...this._buttons.slice(0, current)];
    let path: HTMLButtonElement[];
    switch (ke.key) {
      case 'ArrowDown':
      case rtl ? 'ArrowLeft' : 'ArrowRight':
        path = after;
        break;
      case 'ArrowUp':
      case rtl ? 'ArrowRight' : 'ArrowLeft':
        path = after.reverse();
        break;
      case 'Home':
        path = this._buttons;
        break;
      case 'End':
        path = [...this._buttons].reverse();
        break;
      default:
        return;
    }
    e.preventDefault();
    const next = path.find((btn) => !this._isDisabled(btn));
    if (!next) return;
    this._select(next);
    next.focus();
  };
}

// Type `addEventListener('change', …)` on this element so the listener receives
// a `SegmentChangeEvent` (with `.value`/`.index`) instead of a bare `Event`, with no
// cast. This is the canonical reference for the pattern used across the library.
//
// Why a same-named interface and not a global augmentation: `change` already
// exists in lib.dom's `GlobalEventHandlersEventMap` (typed `Event`), and TS
// forbids re-declaring an existing key with a different type — so colliding
// names (`change`, `select`, `input`, `toggle`) can't be typed globally. Merging
// a same-named `interface SegmentedControl` into the `class SegmentedControl` adds these overloads to
// the element's own type only. (Non-colliding names like `show`/`story-change`
// ARE augmented globally in their event-class module — no per-element block.)
//
// In `(type: K, listener: (ev: SegmentedControlEventMap[K]) => void)`, K is pinned to the
// string literal you pass, and `SegmentedControlEventMap[K]` indexes the event type from it
// (`'change'` → `SegmentChangeEvent`). `this: SegmentedControl` is a fake parameter that types
// `this` inside a non-arrow listener; it emits no runtime code.
//
// Three load-bearing details:
//   1. The `(type: string, …)` fallback overloads are REQUIRED: declaring our
//      own `addEventListener` hides ALL inherited `HTMLElement` overloads, so
//      without them `addEventListener('click', …)` would stop compiling. The
//      typed overload comes first so `'change'` resolves before the fallback.
//   2. This interface sits AFTER the class: the CEM analyzer dedups on the first
//      declaration of the name, so an interface before the class would shadow it
//      and the manifest would extract nothing for this element.
//   3. The merge is flagged by `no-unsafe-declaration-merging` (disabled on the
//      class above) — safe here because we merge only method overloads, never
//      uninitialized properties.
export interface SegmentedControl {
  addEventListener<K extends keyof SegmentedControlEventMap>(
    type: K,
    listener: (this: SegmentedControl, ev: SegmentedControlEventMap[K]) => void,
    options?: boolean | AddEventListenerOptions,
  ): void;
  addEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject,
    options?: boolean | AddEventListenerOptions,
  ): void;
  removeEventListener<K extends keyof SegmentedControlEventMap>(
    type: K,
    listener: (this: SegmentedControl, ev: SegmentedControlEventMap[K]) => void,
    options?: boolean | EventListenerOptions,
  ): void;
  removeEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject,
    options?: boolean | EventListenerOptions,
  ): void;
}
