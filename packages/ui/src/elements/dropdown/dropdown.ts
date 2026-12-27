import { html, unsafeCSS, type PropertyValues } from 'lit';
import type { VirtualElement } from '@floating-ui/dom';
import { LuxenElement } from '../../shared/luxen-element.js';
import { property } from 'lit/decorators.js';
import type { Placement } from '../../shared/placement.js';
import { PopoverController } from '../../shared/controllers/popover.js';
import { behindModal, fromEditable, matchesShortcut, typesText } from '../../shared/shortcut.js';
import { opensElsewhere, replayClick } from '../../shared/link-click.js';
import { tagName } from '../../registry.js';
import {
  levelItems,
  parentItemOf,
  settleRadioGroups,
  type DropdownItem,
} from '../dropdown-item/dropdown-item.js';
import { ShowEvent } from '../../events/show.js';
import { AfterShowEvent } from '../../events/after-show.js';
import { HideEvent } from '../../events/hide.js';
import { AfterHideEvent } from '../../events/after-hide.js';
import hostStyles from '../../shared/styles/host.styles.js';
import menuPanelStyles from '../../shared/styles/menu-panel.styles.js';
import rawStyles from './dropdown.shadow.css?inline';
import { DropdownSelectEvent } from './events.js';
export { DropdownSelectEvent } from './events.js';

const styles = unsafeCSS(rawStyles);

export type { Placement };

/** Keys that decide nothing on their own — pressing one must not drop a pending hover. */
const MODIFIER_KEYS = new Set(['Shift', 'Control', 'Alt', 'AltGraph', 'Meta']);

/** The menus shown now: an open menu goes before a closed one that has the same `shortcut`. */
const shownMenus = new Set<Dropdown>();

/** Keys the menu uses itself: without a modifier, an item's `shortcut` cannot take them while focus is on an item. */
const MENU_KEYS = new Set([
  'ArrowDown',
  'ArrowUp',
  'ArrowLeft',
  'ArrowRight',
  'Home',
  'End',
  'Enter',
  'Escape',
  'Tab',
]);

const overflows = (el: Element) => el.scrollHeight - el.clientHeight >= 1;

/** Whether the user can still scroll `el` by `dy`: down, or up when negative. */
function canScrollBy(el: Element, dy: number): boolean {
  if (!overflows(el)) return false;
  // Firefox computes `visible` for a `<textarea>`, which scrolls all the same.
  const scrolls = el.localName === 'textarea' || /auto|scroll/.test(getComputedStyle(el).overflowY);
  if (!scrolls) return false;
  return dy < 0 ? el.scrollTop > 0 : el.scrollHeight - el.clientHeight - el.scrollTop >= 1;
}

/** `<input>` types that do nothing with the vertical arrow keys. */
const ARROWLESS_INPUT_TYPES = new Set([
  'button',
  'submit',
  'reset',
  'checkbox',
  'image',
  'file',
  'color',
  'hidden',
]);

/** Roles whose keyboard pattern uses the vertical arrow keys. */
const VERTICAL_ARROW_ROLES = new Set([
  'combobox',
  'grid',
  'listbox',
  'radio',
  'radiogroup',
  'scrollbar',
  'slider',
  'spinbutton',
  'textbox',
  'tree',
]);

/**
 * Whether the vertical arrow keys belong to the control the key was pressed in:
 * a text field moves its caret with them, a `<select>` or a radio group changes
 * its value. Looks along the event path up to `boundary`, so a control inside a
 * shadow root counts too.
 */
function ownsVerticalArrows(e: KeyboardEvent, boundary: Element): boolean {
  for (const node of e.composedPath()) {
    if (node === boundary) break;
    if (!(node instanceof HTMLElement)) continue;
    if (node.isContentEditable) return true;
    if (node.localName === 'textarea' || node.localName === 'select') return true;
    if (node.localName === 'input') {
      return !ARROWLESS_INPUT_TYPES.has((node as HTMLInputElement).type);
    }
    const role = node.getAttribute('role');
    if (role && VERTICAL_ARROW_ROLES.has(role)) return true;
  }
  return false;
}

interface DropdownEventMap {
  select: DropdownSelectEvent;
}

export type DropdownMinWidth = 'trigger';

/**
 * What opens the menu from the `trigger` slot: `click` for a button, or
 * `contextmenu` for an area that opens it at the pointer on a right-click.
 */
export type DropdownTrigger = 'click' | 'contextmenu';

/** A point in the viewport, in CSS pixels: the `clientX` and `clientY` of a pointer event. */
export interface DropdownPoint {
  x: number;
  y: number;
}

/** How long a finger or a pen rests on the area before the menu opens, in ms. */
const LONG_PRESS_MS = 700;

/** How far a pressed finger may drift, in CSS pixels, before the press reads as a scroll or a drag. */
const LONG_PRESS_SLOP = 10;

/** How long after a long press's release its click may still arrive, in ms. */
const RELEASE_CLICK_MS = 500;

/** A zero-size box at `point`: the panel opens with its corner there. */
function pointAnchor({ x, y }: DropdownPoint): VirtualElement {
  return { getBoundingClientRect: () => new DOMRect(x, y, 0, 0) };
}

/**
 * The part of `el` inside the viewport. A target taller than half the viewport
 * (a whole table) collapses to its top edge, so the menu opens at its visible
 * top-left corner instead of below the screen.
 */
function elementAnchor(el: Element): VirtualElement {
  return {
    contextElement: el,
    getBoundingClientRect() {
      const r = el.getBoundingClientRect();
      const top = Math.max(r.top, 0);
      const left = Math.max(r.left, 0);
      const width = Math.max(0, Math.min(r.right, window.innerWidth) - left);
      const height = Math.max(0, Math.min(r.bottom, window.innerHeight) - top);
      return new DOMRect(left, top, width, height > window.innerHeight / 2 ? 0 : height);
    },
  };
}

/** The focused element, looking into open shadow roots. */
function deepActiveElement(): HTMLElement | null {
  let el = document.activeElement;
  while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement;
  return el instanceof HTMLElement ? el : null;
}

/** Whether `node` is shown inside `container`: slots and shadow roots are followed, whichever tree owns the node. */
function rendersInside(container: Element, node: Node | null): boolean {
  let at: Node | null = node;
  while (at) {
    if (at === container) return true;
    at =
      (at instanceof Element ? at.assignedSlot : null) ??
      (at instanceof ShadowRoot ? at.host : at.parentNode);
  }
  return false;
}

/** The accessible name the app gave `el` with `aria-labelledby` or `aria-label`, if any. */
function givenName(el: Element): string {
  const root = el.getRootNode() as Document | ShadowRoot;
  // By id rather than with `ariaLabelledByElements`, which crashed Firefox when
  // the trigger was labelled that way.
  const labels = (el.getAttribute('aria-labelledby') ?? '')
    .split(/\s+/)
    .map((id) => (id ? root.getElementById(id) : null))
    .filter((label) => label !== null);
  const name = labels.length
    ? labels.map((label) => label.getAttribute('aria-label') ?? label.textContent ?? '').join(' ')
    : (el.getAttribute('aria-label') ?? '');
  return name.replace(/\s+/g, ' ').trim();
}

/** Where focus goes in the menu once it is open, and whether it shows the focus ring. */
interface FocusOnOpen {
  item: 'first' | 'last';
  visible: boolean;
}

/**
 * @summary A menu of actions or options that opens from a button, or at the pointer as a context menu.
 *
 * A dropdown menu anchored to a trigger element, or opened as a context menu
 * at the pointer.
 *
 * @slot trigger - The element that opens the menu: a button, or with `trigger="contextmenu"` the area that opens it on a right-click.
 * @slot header - Optional content rendered above the menu items (e.g. a user profile row). It stays in view when the items scroll. To separate it from them, end it with an `<l-divider slot="header">` (or `<hr slot="header">`).
 * @slot - Menu content (`l-dropdown-item` elements). Drop an `<l-divider>` (or `<hr>`) between items to render a section separator, and wrap items in an `<l-dropdown-group label="…">` to title a group of them. Nest items with `slot="submenu"` inside an item to create a submenu.
 * @slot footer - Optional content rendered below the menu items (e.g. a version label or shortcut row). It stays in view when the items scroll. To separate it from them, start it with an `<l-divider slot="footer">` (or `<hr slot="footer">`).
 *
 * @csspart panel - The floating menu container.
 *
 * @cssproperty [--background-color=var(--l-color-bg-surface-overlay)] - Panel background color.
 * @cssproperty [--border-radius=var(--l-popover-border-radius)] - Panel border radius.
 * @cssproperty [--padding=var(--l-popover-padding)] - Panel inner padding. Slotted `<l-divider>` elements bleed by this amount on each side to span the panel edges.
 * @cssproperty [--shadow=var(--l-popover-shadow)] - Panel box shadow.
 * @cssproperty [--min-width=10rem] - Smallest width of the panel and its submenus. `min-width="trigger"` replaces it with the trigger's width.
 * @cssproperty [--show-duration=150ms] - Show animation duration.
 * @cssproperty [--hide-duration=100ms] - Hide animation duration.
 *
 * @event show - Fired before the dropdown opens. Cancelable.
 * @event after-show - Fired after the open animation completes.
 * @event hide - Fired before the dropdown closes. Cancelable.
 * @event after-hide - Fired after the close animation completes.
 * @event select - Fired on the selected `l-dropdown-item`, submenu items included, and heard here as it bubbles. Bubbles. Cancelable: `preventDefault()` keeps the menu open; on an item with `href`, it stops the navigation instead, and the menu closes. Properties: `item: DropdownItem`, `value: string`.
 *
 * @customElement l-dropdown
 */
// oxlint-disable-next-line typescript/no-unsafe-declaration-merging -- typed addEventListener overloads merged below; no uninitialized properties.
export class Dropdown extends LuxenElement {
  static override styles = [hostStyles, menuPanelStyles, styles];

  private _floating = new PopoverController(this, {
    getTriggerElement: () => this._triggerEl,
    getFloatingElement: () => this._panelEl,
    getArrowElement: () => null,
    getReferenceElement: () => this._anchor?.ref ?? null,
  });

  /**
   * Where the menu opened when not at the trigger: a point (`show({ x, y })`, a
   * right-click) or the focused element (the Menu key). Kept after the close,
   * for `_restoreFocus`; reset by the next open.
   */
  private _anchor: { ref: VirtualElement; point: boolean } | null = null;
  /** The element that had focus when the menu opened away from its trigger. */
  private _returnFocus: HTMLElement | null = null;
  /** How the next open moves focus into the menu; null leaves it on the trigger. */
  private _focusOnOpen: FocusOnOpen | null = null;
  /** Set by `_openAt` for the update it causes, so `willUpdate` keeps its anchor. */
  private _opening = false;
  /** Whether the panel is shown, which `open` may be ahead of until the next update. */
  private _shown = false;
  /** Set when the `show` or `hide` event of the pending change was already fired. */
  private _announced = false;
  /** Counts the shows and hides: one that is overtaken while it awaits gives up. */
  private _run = 0;
  /** The trigger that received the menu-button attributes. */
  private _wiredTrigger: HTMLElement | null = null;
  /**
   * Whether the pointer has moved since the menu opened or a key was pressed.
   * Until then, a row that comes under a resting pointer (the menu opens or
   * scrolls there) is not hovered: it would take focus from the keyboard.
   */
  private _pointerMoved = false;
  /** The item last made active in this opening, and its place, for when it is removed. */
  private _active: { item: DropdownItem; parent: DropdownItem | null; index: number } | null = null;
  /**
   * The panel is a `manual` popover while it shows away from its trigger. An
   * `auto` one is light-dismissed by the release of the press that opened it:
   * the right button's `pointerup` in Firefox and Safari, the finger's after a
   * long press. The element dismisses a manual panel itself.
   */
  private _manualPopover = false;

  private _pressTimer = 0;
  private _press: { x: number; y: number; id: number } | null = null;
  /** A long press opened the menu: the `click` its release may fire is not a click on the area. */
  private _swallowClick = false;
  /** A pointer is down on the area: a `contextmenu` now comes before its release. */
  private _pointerDown = false;
  /** The Menu key or Shift+F10 is down: the next `contextmenu` comes from the keyboard. */
  private _menuKey = false;

  private _typeaheadBuffer = '';
  private _typeaheadTimeout = 0;

  /** Whether the dropdown is open. */
  @property({ type: Boolean, reflect: true })
  accessor open = false;

  /** Preferred placement of the panel. */
  @property()
  accessor placement: Placement = 'bottom-start';

  /** Distance in pixels from the trigger. Not applied when the menu opens at a point. */
  @property({ type: Number })
  accessor distance = 4;

  /** Disables the dropdown trigger. */
  @property({ type: Boolean, reflect: true })
  accessor disabled = false;

  /**
   * Floor the panel's width at the trigger's width. Set to `trigger` so the
   * panel is never narrower than the trigger; it still grows with its content.
   * Useful for select-like triggers (a date-range or filter button) where the
   * panel should line up with the control. Re-applies if the trigger resizes
   * while open.
   */
  @property({ attribute: 'min-width' })
  accessor minWidth: DropdownMinWidth | undefined;

  /**
   * What opens the menu. `click` makes the slotted `trigger` a menu button.
   * `contextmenu` makes it an area: a right-click, a long press of a finger or
   * a pen, or the Menu key opens the menu at the pointer (near the focused
   * element for the key) instead of the browser's menu. The area gets no
   * menu-button semantics. A listener that calls `preventDefault()` on the
   * area's `contextmenu` event, on the area or inside it, keeps the menu
   * closed.
   */
  @property({ reflect: true })
  accessor trigger: DropdownTrigger = 'click';

  private get _triggerEl(): HTMLElement | null {
    const slot = this.shadowRoot!.querySelector<HTMLSlotElement>('.trigger slot');
    return (slot?.assignedElements({ flatten: true })[0] as HTMLElement) ?? null;
  }

  private get _panelEl(): HTMLElement | null {
    return this.shadowRoot!.querySelector<HTMLElement>('[popover]');
  }

  /** The box of the items, which scrolls in a menu taller than the window. */
  private get _menuEl(): HTMLElement | null {
    return this.shadowRoot?.querySelector<HTMLElement>('[role="menu"]') ?? null;
  }

  /** The enabled items of the root level, those of its `l-dropdown-group` elements included. */
  private _getItems(): DropdownItem[] {
    return this._getAllItems().filter((el) => !el.disabled);
  }

  /** Every item of the root level, disabled ones and those of its groups included. */
  private _getAllItems(): DropdownItem[] {
    const menuSlot = this.shadowRoot!.querySelector<HTMLSlotElement>('slot:not([name])');
    if (!menuSlot) return [];
    return levelItems(menuSlot.assignedElements({ flatten: true }));
  }

  /** Every item in the menu tree, submenu items included. */
  private _getAllItemsDeep(items = this._getAllItems()): DropdownItem[] {
    // An item that is not upgraded yet has no submenu to read.
    return items.flatMap((item) => [
      item,
      ...this._getAllItemsDeep(item._allSubmenuItems?.() ?? []),
    ]);
  }

  /** Every item of the menu level `item` belongs to, itself and the disabled ones included. */
  private _allLevelItemsOf(item: DropdownItem): DropdownItem[] {
    return parentItemOf(item)?._allSubmenuItems() ?? this._getAllItems();
  }

  /** The enabled items of the menu level `item` belongs to (its siblings, itself included). */
  private _levelItemsOf(item: DropdownItem): DropdownItem[] {
    return this._allLevelItemsOf(item).filter((el) => !el.disabled);
  }

  /** The parent item whose submenu contains `item`, or null at the root level. */
  private _parentItemOf(item: DropdownItem | null): DropdownItem | null {
    return item ? parentItemOf(item) : null;
  }

  /** The enabled items of the level that currently holds focus (root level as fallback). */
  private _currentLevelItems(): DropdownItem[] {
    const current = this._getCurrentItem();
    return current ? this._levelItemsOf(current) : this._getItems();
  }

  // --- Public API ---

  /**
   * Opens the menu. Does nothing when the dropdown is disabled or already open, or when a listener cancels the `show` event.
   *
   * Given a point, `{ x, y }` in viewport coordinates (a pointer event's `clientX` and `clientY`), the menu opens there instead of at the trigger, flipping at the screen edges, and focus moves to its first item. Closing it returns focus to the element that had it. It can be called from another event's handler, such as a `contextmenu` listener.
   */
  show(point?: DropdownPoint) {
    if (point) {
      // Called from a button pressed with a key, the focus ring goes on showing.
      const visible = deepActiveElement()?.matches(':focus-visible') ?? false;
      this._openAt({ ref: pointAnchor(point), point: true }, { item: 'first', visible });
    } else this._openAt(null, null);
  }

  /** Closes the menu; focus in it returns to the trigger, or to the element that had it. Does nothing when a listener cancels the `hide` event. */
  hide() {
    if (!this.open || !this.dispatchEvent(new HideEvent())) return;
    this._announced = true;
    this.open = false;
    this._restoreFocus();
  }

  /** Opens the menu when it is closed, closes it when it is open. */
  toggle() {
    if (this.open) this.hide();
    else this.show();
  }

  private _openAt(
    anchor: { ref: VirtualElement; point: boolean } | null,
    focus: FocusOnOpen | null,
  ) {
    if (this.open || this.disabled) return;
    if (!this.dispatchEvent(new ShowEvent())) return;
    this._anchor = anchor;
    this._returnFocus = anchor ? deepActiveElement() : null;
    this._focusOnOpen = focus;
    this._opening = true;
    this._announced = true;
    this.open = true;
  }

  /** Opens the menu from its trigger with focus on an item, or moves focus there when it is open. */
  private _enterMenu(item: FocusOnOpen['item']) {
    if (!this._shown) this._openAt(null, { item, visible: true });
    else if (item === 'first') this._focusFirstItem();
    else this._focusLastItem();
  }

  /**
   * Focus back to the trigger, or to the element that had it when the menu
   * opened elsewhere. When that was the page itself (a right-click on text
   * moves focus to `<body>`), focus leaves the closed menu for the page: some
   * browsers would keep it on a hidden item. Focus the app has already moved
   * out of the menu stays where it is. Returns whether focus moved.
   */
  private _restoreFocus(): boolean {
    if (!this._hasFocusInMenu()) return false;
    const target = this._anchor ? this._returnFocus : this._triggerEl;
    if (target && target !== document.body && target.isConnected) target.focus();
    // No such element, or one that cannot take focus (a disabled button).
    if (this._hasFocusInMenu()) deepActiveElement()?.blur();
    return true;
  }

  private _hasFocusInMenu(): boolean {
    const panel = this._panelEl;
    return panel !== null && rendersInside(panel, deepActiveElement());
  }

  // --- Lifecycle ---

  override connectedCallback() {
    super.connectedCallback();
    this.addEventListener('items-change', this._onMenuSlotChange);
    window.addEventListener('keydown', this._onWindowKeyDown);
    // Opened while it was out of the page, where a popover cannot show.
    if (this.hasUpdated && this.open) this.requestUpdate('open', false);
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this._cancelHoverIntent({ forget: true });
    this._cancelLongPress();
    this._listenForDismiss(false);
    window.removeEventListener('keydown', this._onWindowKeyDown);
    this._clearTypeahead();
    shownMenus.delete(this);
    if (!this._shown) return;
    // The browser closes a popover that leaves the page, with no event: start
    // closed again if the element comes back (a sorted list, a kept-alive view).
    this._run++;
    this._shown = false;
    this._active = null;
    this.open = false;
    if (this.trigger !== 'contextmenu') this._triggerEl?.setAttribute('aria-expanded', 'false');
    // `moveBefore()` keeps the panel showing.
    const panel = this._panelEl;
    if (panel?.matches(':popover-open')) panel.hidePopover();
  }

  override willUpdate(changed: PropertyValues<this>) {
    if (changed.has('open') && this.open && !this._shown) {
      // Opened by the property or the attribute: at the trigger.
      if (!this._opening) {
        this._anchor = null;
        this._returnFocus = null;
        this._focusOnOpen = null;
      }
      this._opening = false;
      // A panel still showing (its close animation running) is hidden before
      // it changes type: changing the attribute would hide it after it shows
      // again. `_onToggle` ignores the `closed` toggle of that hide.
      const manual = this._anchor !== null;
      const panel = this._panelEl;
      if (manual !== this._manualPopover && panel?.matches(':popover-open')) panel.hidePopover();
      this._manualPopover = manual;
    }
  }

  override updated(changed: PropertyValues<this>) {
    if (changed.has('trigger') && changed.get('trigger') !== undefined) this._syncTrigger();
    const announced = this._announced;
    this._announced = false;
    // Compared with what is shown, not with the previous `open`: the first
    // update, or a change taken back before it landed, has nothing to do.
    if (!changed.has('open') || this.open === this._shown || !this.isConnected) return;
    // A canceled event puts `open` back after this update, not from inside it.
    if (this.open) {
      if (announced || this.dispatchEvent(new ShowEvent())) void this._showPanel();
      else queueMicrotask(() => (this.open = false));
    } else if (announced || this.dispatchEvent(new HideEvent())) {
      void this._hidePanel();
    } else {
      queueMicrotask(() => (this.open = true));
    }
  }

  // --- Open/Close ---

  private async _showPanel() {
    const panel = this._panelEl;
    if (!panel) return;
    const run = ++this._run;
    this._shown = true;
    this._pointerMoved = false;
    shownMenus.add(this);
    const posOpts = {
      placement: this.placement,
      // A point opens the panel with its corner on it, the way a context menu does.
      distance: this._anchor?.point ? 0 : this.distance,
      // Away from the trigger there is no trigger width to match.
      minWidth: this._anchor ? undefined : this.minWidth,
      fitViewport: true,
    };

    // The trigger's name may have changed since it was slotted.
    this._syncTrigger();
    panel.showPopover();
    this._listenForDismiss(panel.popover === 'manual');
    await this._floating.updatePosition(posOpts);
    if (run !== this._run) return;
    void this._floating.animateShow(panel);
    this._floating.startPositioning(posOpts);
    if (this._focusOnOpen) {
      // `startPositioning` measures the panel again without its height cap, which
      // drops its scroll position: focus once that is done, or the last item of a
      // tall menu ends up out of view.
      await this._floating.updatePosition(posOpts);
      if (run !== this._run) return;
      const { item, visible } = this._focusOnOpen;
      this._focusOnOpen = null;
      const items = this._getItems();
      const target = item === 'first' ? items[0] : items[items.length - 1];
      if (target) this._setActiveItem(target, { focusVisible: visible });
    }
    // Interrupted animations reject: whatever interrupted them has the panel.
    await Promise.allSettled(panel.getAnimations().map((animation) => animation.finished));
    if (run === this._run) this.dispatchEvent(new AfterShowEvent());
  }

  private async _hidePanel() {
    const panel = this._panelEl;
    if (!panel) return;
    const run = ++this._run;
    this._shown = false;
    shownMenus.delete(this);
    this._active = null;
    this._clearTypeahead();
    this._listenForDismiss(false);
    this._floating.stopPositioning();
    this._closeAllSubmenus();
    if (this.trigger !== 'contextmenu') this._triggerEl?.setAttribute('aria-expanded', 'false');
    // Closed by the `open` property, with focus still in the menu.
    this._restoreFocus();
    const finished = await this._floating.animateHide(panel);
    if (!finished || run !== this._run) return;
    if (panel.matches(':popover-open')) panel.hidePopover();
    this.dispatchEvent(new AfterHideEvent());
  }

  // --- Submenus ---

  private _hoverTimer = 0;
  private _hoverItem: DropdownItem | null = null;

  private async _openSubmenu(item: DropdownItem, { focus = false } = {}) {
    // A pending hover timer may fire after the menu closed or unmounted
    if (!this.open || !this.isConnected) return;
    // Only one submenu open per level. If a sibling we're about to close holds
    // the focus (keyboard focus inside it, mouse hovers another row), the panel
    // would vanish under the focus and drop it to <body> — move focus to `item`
    // first so the roving tabindex stays coherent.
    let stealsFocus = false;
    const focused = deepActiveElement();
    for (const sibling of this._allLevelItemsOf(item)) {
      if (sibling === item) continue;
      if (rendersInside(sibling, focused)) stealsFocus = true;
      sibling.closeSubmenu();
    }
    if (stealsFocus && !focus) this._setActiveItem(item);
    item.openSubmenu();
    if (focus) {
      await item.updateComplete;
      const first = item.getSubmenuItems()[0];
      if (first) this._setActiveItem(first);
    }
  }

  /**
   * Drop the pending hover-open. A click or a key press is an explicit decision
   * that supersedes it — left armed, the timer would fire afterwards and reopen
   * a submenu the user just closed. By default `_hoverItem` is kept, so staying
   * on the same row doesn't re-arm it; `forget` also clears it, for when the
   * pointer leaves the row or the menu goes away.
   */
  private _cancelHoverIntent({ forget = false } = {}) {
    clearTimeout(this._hoverTimer);
    if (forget) this._hoverItem = null;
  }

  private _closeAllSubmenus() {
    this._cancelHoverIntent({ forget: true });
    for (const item of this._getAllItems()) item.closeSubmenu();
  }

  /**
   * The item targeted by a pointer event, via the composed path. Returns null
   * for hits inside an item's submenu panel that miss every nested item row
   * (e.g. the panel padding) — those must not read as hits on the parent item.
   */
  private _itemFromEvent(e: Event): DropdownItem | null {
    const path = e.composedPath();
    const itemTag = tagName('dropdown-item').toUpperCase();
    const item =
      path.find((n): n is DropdownItem => n instanceof Element && n.tagName === itemTag) ?? null;
    if (!item) return null;
    const row = item.shadowRoot?.querySelector('.item');
    if (row && !path.includes(row)) {
      // The path reached the item host but not its row. Reject only when the
      // hit actually landed inside this item's own submenu panel (its padding),
      // which must not read as a selection of the parent item.
      //
      // Why not `return null` outright: a click dispatched on the host element
      // — `item.click()`, a synthetic MouseEvent, or a testing tool (Cypress,
      // Playwright) whose coordinate hit-test resolves to the host rather than
      // the inner row — produces a path with neither the row nor the submenu in
      // it. Such programmatic activation should still select the item. Checking
      // for the submenu explicitly (instead of the absent row) is also
      // retargeting-independent, so it holds regardless of which shadow tree the
      // listener sits in.
      const submenu = item.shadowRoot?.querySelector('.submenu');
      if (submenu && path.includes(submenu)) return null;
    }
    return item;
  }

  // --- Focus management ---

  /**
   * Makes `item`'s row the menu's one Tab stop: a single roving tabindex for the
   * whole tree, submenu items included. Returns the row.
   */
  private _setTabStop(item: DropdownItem): HTMLElement | null {
    const itemEl = item.shadowRoot?.querySelector<HTMLElement>('.item');
    if (!itemEl) return null;
    this._active = {
      item,
      parent: parentItemOf(item),
      index: this._levelItemsOf(item).indexOf(item),
    };
    for (const i of this._getAllItemsDeep()) {
      i.shadowRoot?.querySelector<HTMLElement>('.item')?.setAttribute('tabindex', '-1');
    }
    itemEl.setAttribute('tabindex', '0');
    return itemEl;
  }

  private _setActiveItem(item: DropdownItem, focusOptions?: FocusOptions) {
    const itemEl = this._setTabStop(item);
    if (!itemEl) return;
    itemEl.focus(focusOptions);
    // Firefox leaves a row that is partly in view where it is, cut.
    itemEl.scrollIntoView({ block: 'nearest' });

    // APG: moving focus within a level collapses any sibling's open submenu, so
    // an unfocused parent never keeps aria-expanded="true". The active item's
    // own submenu (one level down) is untouched — `item` is not its own sibling.
    for (const sibling of this._allLevelItemsOf(item)) {
      if (sibling !== item) sibling.closeSubmenu();
    }
  }

  // Only keyboard paths land here (a key on the trigger, Home/End). Firefox
  // decides :focus-visible for scripted focus from where focus came from, so a
  // trigger reached by mouse would leave the first item without a ring.
  private _focusFirstItem(items = this._getItems()) {
    if (items.length) this._setActiveItem(items[0], { focusVisible: true });
  }

  private _focusLastItem(items = this._getItems()) {
    if (items.length) this._setActiveItem(items[items.length - 1], { focusVisible: true });
  }

  /** The item that has focus: moved there by a key, a click, or the app. */
  private _getCurrentItem(): DropdownItem | null {
    return (
      this._getAllItemsDeep().find((item) =>
        item.shadowRoot?.activeElement?.classList.contains('item'),
      ) ?? null
    );
  }

  /** Moves focus to the next (1) or previous (-1) enabled item of the level, wrapping. */
  private _focusStep(diff: 1 | -1) {
    const current = this._getCurrentItem();
    if (!current) return diff > 0 ? this._focusFirstItem() : this._focusLastItem();
    // Counted among all the items: the current one may just have been disabled.
    const items = this._allLevelItemsOf(current);
    const n = items.length;
    let index = items.indexOf(current);
    for (let step = 0; step < n; step++) {
      index = (index + diff + n) % n;
      if (!items[index].disabled) return this._setActiveItem(items[index]);
    }
  }

  /**
   * The app removed the focused item, which drops focus on the page: move it to
   * the item that took its place, else to the last one, else to the parent item.
   */
  private _recoverFocus() {
    const active = this._active;
    if (!this._shown || !active) return;
    const focused = deepActiveElement();
    if (focused && focused !== document.body) return;
    // Put back right away (a sorted list): it keeps focus.
    const panel = this._panelEl;
    if (panel && rendersInside(panel, active.item)) return this._setActiveItem(active.item);
    const parent = active.parent?.isConnected ? active.parent : null;
    const items = parent?.getSubmenuItems() ?? this._getItems();
    const next = items[Math.min(Math.max(active.index, 0), items.length - 1)] ?? parent;
    if (next) this._setActiveItem(next);
  }

  // --- Typeahead ---

  /** The enabled item of the current level whose text starts with `text`, looking from the current one on, or just after it. */
  private _findItem(text: string, from: 'current' | 'next'): DropdownItem | undefined {
    const current = this._getCurrentItem();
    const items = current ? this._allLevelItemsOf(current) : this._getAllItems();
    const start = current ? items.indexOf(current) + (from === 'next' ? 1 : 0) : 0;
    return [...items.slice(start), ...items.slice(0, start)].find(
      (item) => !item.disabled && item.getTextLabel().toLowerCase().startsWith(text),
    );
  }

  private _handleTypeahead(key: string) {
    clearTimeout(this._typeaheadTimeout);
    this._typeaheadBuffer += key.toLowerCase();
    this._typeaheadTimeout = window.setTimeout(() => this._clearTypeahead(), 500);

    const text = this._typeaheadBuffer;
    let match = text.length > 1 ? this._findItem(text, 'current') : undefined;
    // APG: a letter moves to the next item that starts with it, so pressing it
    // again goes through them all.
    if (!match && text === text[0].repeat(text.length)) {
      match = this._findItem(text[0], 'next');
    }
    if (match) this._setActiveItem(match);
  }

  private _clearTypeahead() {
    clearTimeout(this._typeaheadTimeout);
    this._typeaheadBuffer = '';
  }

  /** Whether a Space goes on with the text being typed ("New folder") instead of activating the item. */
  private _isTypingSpace(): boolean {
    return (
      this._typeaheadBuffer !== '' &&
      this._findItem(`${this._typeaheadBuffer} `, 'current') !== undefined
    );
  }

  // --- Shortcuts ---

  /** The item whose `shortcut` is pressed, unless the item or one of its parent items can't be used. */
  private _shortcutItem(e: KeyboardEvent): DropdownItem | undefined {
    if (e.defaultPrevented || e.isComposing || e.repeat || this.disabled) return undefined;
    const group = `${tagName('dropdown-group')}[hidden]`;
    const usable = (item: DropdownItem | null): boolean =>
      !item ||
      (!item.disabled && !item.hidden && !item.closest(group) && usable(parentItemOf(item)));
    const onItem = this._shown && this._itemFromEvent(e) !== null;
    return this._getAllItemsDeep().find(
      (item) =>
        item._shortcutCombinations?.some(
          (combo) =>
            matchesShortcut(e, combo) &&
            // A key that types text is left to the field that has focus, and in
            // the menu to the typeahead.
            !(
              typesText(combo) &&
              (fromEditable(e) || (onItem && (combo.key.length === 1 || MENU_KEYS.has(combo.key))))
            ),
        ) && usable(item),
    );
  }

  private _runShortcut(e: KeyboardEvent): boolean {
    const item = this._shortcutItem(e);
    if (!item) return false;
    e.preventDefault();
    this._activate(item);
    return true;
  }

  /**
   * An item's `shortcut` selects it from anywhere on the page, but not from a
   * modal dialog the menu is not in. The first menu to take a key prevents its
   * default, and the others then leave it alone.
   */
  private _onWindowKeyDown = (e: KeyboardEvent) => {
    // A menu opened at a point acts on what was under it: closed, on nothing.
    if (!this._shown && (this.trigger === 'contextmenu' || !this._triggerEl)) return;
    if (behindModal(e, this)) return;
    if (!this._shown) {
      for (const menu of shownMenus) if (menu._shortcutItem(e) && !behindModal(e, menu)) return;
    }
    this._runShortcut(e);
  };

  // --- Event handlers ---

  /**
   * Expose menu-button semantics on whatever element is slotted as the trigger,
   * and give the root `role="menu"` panel an accessible name derived from it.
   * Runs when the trigger is slotted or swapped, and at each opening.
   */
  private _syncTrigger = () => {
    const trigger = this._triggerEl;
    // An area (a table, a list) is not a menu button: it keeps its own role and
    // states.
    const button = this.trigger === 'contextmenu' ? null : trigger;
    if (this._wiredTrigger && this._wiredTrigger !== button) {
      this._wiredTrigger.removeAttribute('aria-haspopup');
      this._wiredTrigger.removeAttribute('aria-expanded');
    }
    this._wiredTrigger = button;
    button?.setAttribute('aria-haspopup', 'menu');
    button?.setAttribute('aria-expanded', String(this._shown));

    // The trigger's name is copied onto the menu as an `aria-label`: an id
    // cannot cross the shadow boundary, and testing tools do not read
    // `ariaLabelledByElements` yet. An area's text would be the whole area's.
    const name =
      (trigger && givenName(trigger)) || (button?.textContent?.replace(/\s+/g, ' ').trim() ?? '');
    const menu = this.shadowRoot?.querySelector<HTMLElement>('[role="menu"]');
    if (name) menu?.setAttribute('aria-label', name);
    else menu?.removeAttribute('aria-label');
  };

  /**
   * A text field in a slot fires the native `select` when its text is selected,
   * and it bubbles: stopped here, so that `select` on the element always
   * carries an item.
   */
  private _onSelect = (e: Event) => {
    const target = e.composedPath()[0];
    if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) {
      e.stopPropagation();
    }
  };

  private _onTriggerClick = (e: MouseEvent) => {
    if (this.disabled || this.trigger === 'contextmenu') return;
    // The pointerdown that produced this click already light-dismissed the panel:
    // `open` still reads true, but the panel has left the top layer and the
    // queued `toggle` owns the close (and its `hide` event). Closing here too
    // would emit a second one. A keyboard activation never gets here — no
    // light-dismiss, so the panel is still open.
    if (this.open && !this._panelEl?.matches(':popover-open')) return;
    // Space/Enter on a native button dispatches click with detail=0; focus the
    // first item so the menu is keyboard-navigable immediately on open.
    if (!this.open && e.detail === 0) this._enterMenu('first');
    else this.toggle();
  };

  private _onTriggerKeyDown = (e: KeyboardEvent) => {
    if (this.disabled) return;
    if (this.trigger === 'contextmenu') {
      // An area's arrow keys belong to its content (a grid, a list): only note
      // the keys whose `contextmenu` comes from the keyboard.
      if (e.key === 'ContextMenu' || (e.key === 'F10' && e.shiftKey)) this._menuKey = true;
      if (e.key === 'Escape' && this.open) {
        e.preventDefault();
        this.hide();
      }
      return;
    }

    if (e.key === 'Escape') {
      // A pointer-opened menu leaves focus on the trigger, so `_onPanelKeyDown`
      // never sees the key. The platform's popover light-dismiss normally covers
      // that, but it runs as a close request the page can suppress — any
      // `preventDefault()` on the Escape keydown (a common app-level shortcut
      // handler) leaves the menu stuck open. Close it here, and preventDefault
      // so the close request doesn't race our animated hide.
      if (!this.open) return;
      e.preventDefault();
      this.hide();
      // Focus is already on the trigger — nothing to restore.
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      this._enterMenu('first');
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      this._enterMenu('last');
    } else if (e.key === 'Enter' && e.repeat) {
      // Still held from the item it selected: it would open the menu again.
      e.preventDefault();
    }
  };

  // --- Context menu ---

  /**
   * The Menu key and Shift+F10 fire `contextmenu` on the focused element: on
   * keydown, or on keyup on Windows. Chromium gives that event `button` -1 and
   * the spec an empty `pointerType`; other browsers may give it the point
   * (0, 0). The flag covers the rest.
   */
  private _isKeyboardContextMenu(e: MouseEvent): boolean {
    return (
      this._menuKey ||
      e.button === -1 ||
      (e as PointerEvent).pointerType === '' ||
      (e.clientX === 0 && e.clientY === 0)
    );
  }

  private _onTriggerKeyUp = () => {
    if (this._menuKey) setTimeout(() => (this._menuKey = false));
  };

  private _onContextMenu = (e: MouseEvent) => {
    if (this.trigger !== 'contextmenu' || this.disabled || e.defaultPrevented) return;
    e.preventDefault();
    this._cancelLongPress();
    const keyboard = this._isKeyboardContextMenu(e);
    this._menuKey = false;
    // A long press the browser turned into `contextmenu` itself: the click its
    // release may fire is not a click on the area either.
    const pointerType = (e as PointerEvent).pointerType;
    if (pointerType === 'touch' || pointerType === 'pen') {
      this._swallowClick = true;
      // Fired after the finger lifted (Windows): no release left to clear it.
      if (!this._pointerDown) this._stopSwallowingSoon();
    }
    // A touch browser that fires `contextmenu` on a long press of its own, after
    // the element's: the menu is already open.
    if (this.open) return;
    const target = e.composedPath()[0];
    this._openAt(
      keyboard && target instanceof Element
        ? { ref: elementAnchor(target), point: false }
        : { ref: pointAnchor({ x: e.clientX, y: e.clientY }), point: true },
      { item: 'first', visible: keyboard },
    );
  };

  /**
   * A long press of a finger or a pen fires `contextmenu` on the pressed
   * element, which then opens the menu like a right-click. Safari on iOS fires
   * no `contextmenu` of its own, and the app's own listener finds the row it
   * was fired on the same way for every input.
   */
  private _onAreaPointerDown = (e: PointerEvent) => {
    this._menuKey = false;
    this._swallowClick = false;
    this._pointerDown = true;
    if (this.trigger !== 'contextmenu' || this.disabled || !e.isPrimary) return;
    if (e.pointerType !== 'touch' && e.pointerType !== 'pen') return;
    this._cancelLongPress();
    const target = e.composedPath()[0];
    const { clientX, clientY, screenX, screenY, pointerId, pointerType } = e;
    this._press = { x: clientX, y: clientY, id: pointerId };
    this._pressTimer = window.setTimeout(() => {
      this._press = null;
      this._swallowClick = true;
      target.dispatchEvent(
        new PointerEvent('contextmenu', {
          bubbles: true,
          cancelable: true,
          composed: true,
          clientX,
          clientY,
          screenX,
          screenY,
          pointerId,
          pointerType,
          isPrimary: true,
          button: 2,
        }),
      );
    }, LONG_PRESS_MS);
  };

  /**
   * Some touch browsers fire a `click` when the finger of a long press lifts:
   * it would also activate the row the menu is about. Stopped in the capture
   * phase, before it reaches anything in the area.
   */
  private _onAreaClickCapture = {
    capture: true,
    handleEvent: (e: MouseEvent) => {
      if (!this._swallowClick) return;
      this._swallowClick = false;
      e.preventDefault();
      e.stopPropagation();
    },
  };

  /** A press that drifts is a scroll or a drag, not a long press. */
  private _onAreaPointerMove = (e: PointerEvent) => {
    const press = this._press;
    if (!press || e.pointerId !== press.id) return;
    if (Math.hypot(e.clientX - press.x, e.clientY - press.y) > LONG_PRESS_SLOP) {
      this._cancelLongPress();
    }
  };

  private _onAreaPointerEnd = (e: PointerEvent) => {
    this._pointerDown = false;
    if (this._press && e.pointerId === this._press.id) this._cancelLongPress();
    if (this._swallowClick) this._stopSwallowingSoon();
  };

  /**
   * A browser that fires no click on the release of a long press (Safari on
   * iOS): a later click with no press, from a key or a screen reader, is a
   * real one.
   */
  private _stopSwallowingSoon() {
    setTimeout(() => (this._swallowClick = false), RELEASE_CLICK_MS);
  }

  /** Holding a finger on text starts a selection: not while a long press may open the menu. */
  private _onAreaSelectStart = (e: Event) => {
    if (this._press) e.preventDefault();
  };

  private _cancelLongPress() {
    clearTimeout(this._pressTimer);
    this._press = null;
  }

  /**
   * Light dismiss for a `manual` panel: a press outside it, or Escape that no
   * one handled while focus is outside it. In the capture phase, so a press
   * that opened the menu from its own handler is already past.
   */
  private _listenForDismiss(on: boolean) {
    document.removeEventListener('pointerdown', this._onDocumentPointerDown, true);
    document.removeEventListener('keydown', this._onDocumentKeyDown);
    if (!on) return;
    document.addEventListener('pointerdown', this._onDocumentPointerDown, true);
    document.addEventListener('keydown', this._onDocumentKeyDown);
  }

  private _onDocumentPointerDown = (e: PointerEvent) => {
    const panel = this._panelEl;
    if (!this.open || !panel) return;
    const path = e.composedPath();
    if (path.includes(panel)) return;
    // A menu button's own click closes the menu: closing here would let that
    // click open it again.
    const button = this.trigger !== 'contextmenu' ? this._triggerEl : null;
    if (button && path.includes(button)) return;
    this.hide();
  };

  private _onDocumentKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape' && !e.defaultPrevented && this.open) this.hide();
  };

  private _onPanelKeyDown = (e: KeyboardEvent) => {
    if (!MODIFIER_KEYS.has(e.key)) {
      this._cancelHoverIntent();
      this._pointerMoved = false;
    }
    // Before the keys of the menu: Ctrl+ArrowDown may be a shortcut.
    if (this._runShortcut(e)) return;
    if (e.key === 'Tab') this._noteTab();
    const onItem = this._itemFromEvent(e) !== null;
    // The app gave the key a meaning of its own (Alt+ArrowDown to move an item
    // down), or the control has already handled it. From an item, Escape closes
    // all the same: an app that cancels it for the whole page would leave the
    // menu stuck open.
    if (e.defaultPrevented && !(onItem && e.key === 'Escape')) return;
    // Focus is on a control of the `header` or `footer` slot (a link, a
    // button, a field): the menu keys are not ours there. Enter and Space must
    // reach the control, and a typed letter must not be read as typeahead.
    // Escape still closes, and the vertical arrows step back into the items —
    // unless the control uses them itself (a caret to move, a value to step).
    if (!onItem) {
      if (e.key === 'Escape') {
        e.preventDefault();
        this.hide();
      } else if (
        (e.key === 'ArrowDown' || e.key === 'ArrowUp') &&
        ownsVerticalArrows(e, e.currentTarget as Element)
      ) {
        return;
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        this._focusFirstItem();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        this._focusLastItem();
      }
      return;
    }
    // Submenus open on the inline-end side: the arrow that points there opens
    // them, the other one closes them.
    const rtl = this.matches(':dir(rtl)');
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        this._focusStep(1);
        break;
      case 'ArrowUp':
        e.preventDefault();
        this._focusStep(-1);
        break;
      case 'Home':
        e.preventDefault();
        this._focusFirstItem(this._currentLevelItems());
        break;
      case 'End':
        e.preventDefault();
        this._focusLastItem(this._currentLevelItems());
        break;
      case rtl ? 'ArrowLeft' : 'ArrowRight': {
        const current = this._getCurrentItem();
        // Kept from the browser with no submenu too: it would scroll the page,
        // and Firefox may take focus out of the menu.
        if (current) e.preventDefault();
        if (current?.hasSubmenu && !current.disabled) {
          void this._openSubmenu(current, { focus: true });
        }
        break;
      }
      case rtl ? 'ArrowRight' : 'ArrowLeft': {
        const current = this._getCurrentItem();
        if (current) e.preventDefault();
        const parentItem = this._parentItemOf(current);
        if (parentItem) {
          parentItem.closeSubmenu();
          this._setActiveItem(parentItem);
        }
        break;
      }
      case 'Escape': {
        // Close one level at a time: a submenu first, the menu itself at the root
        e.preventDefault();
        const parentItem = this._parentItemOf(this._getCurrentItem());
        if (parentItem) {
          parentItem.closeSubmenu();
          this._setActiveItem(parentItem);
        } else {
          this.hide();
        }
        break;
      }
      // Tab is not handled here: focus moves on naturally, and the menu closes
      // once it has left the panel — see `_onPanelFocusOut`.
      case 'Enter':
      case ' ':
        // ⌘ or Ctrl with Enter on a link: the browser opens a new tab itself.
        if (e.key === 'Enter' && opensElsewhere(e) && !e.repeat && this._getCurrentItem()?._link) {
          break;
        }
        e.preventDefault();
        // Held since it opened the menu, or a submenu: not a choice of the item.
        if (e.repeat) break;
        if (e.key === ' ' && this._isTypingSpace()) {
          this._handleTypeahead(e.key);
          break;
        }
        // APG: Enter activates the item and closes the menu; Space checks a
        // checkbox or radio item and leaves the menu open.
        this._selectCurrentItem({ close: e.key === 'Enter' });
        break;
      default:
        if (e.key.length === 1 && !e.ctrlKey && !e.metaKey) {
          // Taken: it runs no one-letter shortcut of the page.
          e.preventDefault();
          this._handleTypeahead(e.key);
        }
    }
  };

  // --- Scrolling from the header and the footer ---

  /**
   * Scrolls the items, which the browser does not do from the `header` and the
   * `footer`: they are outside the box that scrolls, and it would scroll the
   * page behind instead. Then the panel, when the header and the footer are too
   * tall for the window.
   */
  private _scrollItems(e: Event, dy: number) {
    const panel = this._panelEl;
    const menu = this._menuEl;
    if (!panel || !menu || !dy || e.defaultPrevented) return;
    const path = e.composedPath();
    // A field, a submenu or the list itself, under the pointer: the browser
    // scrolls it.
    const scrollsItself = path
      .slice(0, path.indexOf(panel))
      .some((n) => n instanceof Element && (n.matches('[popover]') || canScrollBy(n, dy)));
    if (scrollsItself) return;
    const boxes = [menu, panel];
    // A menu that fits leaves the wheel to the page.
    if (!boxes.some(overflows)) return;
    // Not cancelable once the browser scrolls: the list, which has reached its end.
    if (e.cancelable) e.preventDefault();
    const box = boxes.find((el) => canScrollBy(el, dy));
    if (box) box.scrollTop += dy;
  }

  private _onPanelWheel = {
    passive: false,
    handleEvent: (e: WheelEvent) => {
      // Ctrl zooms the page. `deltaY` is in pixels as long as `deltaMode` is not
      // read: Firefox then gives lines.
      if (!e.ctrlKey && Math.abs(e.deltaY) > Math.abs(e.deltaX)) this._scrollItems(e, e.deltaY);
    },
  };

  private _touch = { x: 0, y: 0 };

  private _onPanelTouchStart = {
    passive: true,
    handleEvent: (e: TouchEvent) => {
      const { clientX: x, clientY: y } = e.touches[0];
      this._touch = { x, y };
    },
  };

  private _onPanelTouchMove = {
    passive: false,
    handleEvent: (e: TouchEvent) => {
      // Two fingers zoom. On the items, the browser scrolls, with its momentum.
      if (e.touches.length > 1 || (this._menuEl && e.composedPath().includes(this._menuEl))) return;
      const { clientX: x, clientY: y } = e.touches[0];
      const from = this._touch;
      this._touch = { x, y };
      // Sideways, the finger may be moving a slider.
      if (Math.abs(y - from.y) > Math.abs(x - from.x)) this._scrollItems(e, from.y - y);
    },
  };

  private _onItemClick = (e: MouseEvent) => {
    const item = this._itemFromEvent(e);
    if (!item || item.disabled) return;
    // The arrow keys go on from the clicked item when the menu stays open.
    if (item.hasSubmenu || item._checkable) this._setActiveItem(item);
    if (item.hasSubmenu) {
      // A parent item toggles its submenu instead of selecting
      this._cancelHoverIntent();
      if (item.submenuOpen) item.closeSubmenu();
      else void this._openSubmenu(item);
      return;
    }
    const link = item._link;
    // The browser opens the link in a new tab: nothing is selected here, and an
    // app that routes on `select` would open the page a second time. The menu
    // stays open, with the clicked item as its Tab stop.
    if (link && opensElsewhere(e)) {
      this._setActiveItem(item);
      return;
    }
    // The browser follows the link after this listener, unless `select` was canceled.
    if (!this._selectItem(item) && link) e.preventDefault();
  };

  /** A middle click opens a link in a new tab, a right click its context menu: the menu stays open. */
  private _onItemAuxClick = (e: MouseEvent) => {
    const item = this._itemFromEvent(e);
    if (item?._link) this._setActiveItem(item);
  };

  /**
   * A click that missed the link of its item, made by a script on the item
   * itself, is replaced by one on the link. In the capture phase, before any
   * listener on the item: the page hears a single click.
   */
  private _onMenuClickCapture = {
    capture: true,
    handleEvent: (e: MouseEvent) => {
      const link = this._itemFromEvent(e)?._link;
      if (!link || e.composedPath().includes(link)) return;
      e.preventDefault();
      e.stopPropagation();
      replayClick(link, e);
    },
  };

  /** Open submenus on hover after a short intent delay; hovering a sibling closes them. */
  private _onPanelPointerOver = (e: PointerEvent) => {
    // Touch taps fire pointerover too — they must only toggle via click,
    // or the hover timer would reopen a submenu the tap just closed.
    if (e.pointerType !== 'mouse' || !this._pointerMoved) return;
    const item = this._itemFromEvent(e);
    if (item === this._hoverItem) return;
    this._cancelHoverIntent();
    this._hoverItem = item;
    if (!item || item.disabled) return;
    this._hoverTimer = window.setTimeout(() => {
      void this._openSubmenu(item);
    }, 100);
  };

  /** The first move after a rest hovers the row the pointer is on. */
  private _onPanelPointerMove = (e: PointerEvent) => {
    // Some browsers fire a move with no distance when the page changes under the pointer.
    if (this._pointerMoved || (e.movementX === 0 && e.movementY === 0)) return;
    this._pointerMoved = true;
    this._onPanelPointerOver(e);
  };

  private _onPanelPointerOut = (e: PointerEvent) => {
    // pointerout also fires between parts of the same row — a slotted icon and
    // the row padding (the related target arrives retargeted to the item host).
    // Forgetting the row there would let the next pointerover re-arm the timer
    // and reopen a submenu a click just closed. Leaving the row is pointerover's
    // call, or this one's once the pointer exits the panel.
    const to = e.relatedTarget;
    if (
      this._hoverItem &&
      to instanceof Element &&
      to.closest(tagName('dropdown-item')) === this._hoverItem
    ) {
      return;
    }
    this._cancelHoverIntent({ forget: true });
  };

  /** The items changed, at any level: a `slotchange`, or the `items-change` of a group or a parent item. */
  private _onMenuSlotChange = () => {
    const items = this._getAllItems();
    this._menuEl?.toggleAttribute('data-has-items', items.length > 0);
    settleRadioGroups(items);
    this._recoverFocus();
  };

  // --- Leaving the menu with Tab ---

  private _tabbing = false;

  /**
   * Tab moves focus as the default action of its keydown, right after our
   * handlers return. The flag covers that window only, so a `focusout` with no
   * destination reads as "Tab went past the last element of the page" and not
   * as the window losing focus.
   */
  private _noteTab() {
    this._tabbing = true;
    setTimeout(() => (this._tabbing = false));
  }

  /**
   * APG: Tab closes the menu and its submenus, and focus moves on. Closing on
   * the keydown itself would hide the panel under a control of the `header` or
   * `footer` slot that Tab is about to reach, and drop the focus to `<body>`.
   * So the menu closes when Tab has actually taken the focus out of it: those
   * controls stay reachable, and the menu still never stays open behind it.
   *
   * Only a focus move made by Tab counts. A pointer press elsewhere (the
   * trigger included) is light-dismiss's to close, through `_onToggle` and the
   * trigger's own click; closing here as well would emit a second `hide`, or
   * let that click reopen the menu.
   */
  private _onPanelFocusOut = (e: FocusEvent) => {
    if (!this.open || !this._tabbing) return;
    const to = e.relatedTarget;
    const panel = this._panelEl;
    if (!(to instanceof Node) || !panel || !rendersInside(panel, to)) {
      this.hide();
      return;
    }
    // Tab moved from an item to a control of the `header` or `footer` slot: the
    // item tree is left behind, its submenus with it.
    const from = this._itemFromEvent(e);
    if (from && !(to instanceof Element && to.closest(tagName('dropdown-item')))) {
      this._leaveItemTree(from);
    }
  };

  /**
   * Closes every submenu and moves the menu's one Tab stop to the root item
   * that holds `from`, so Shift+Tab comes back to a row that is still shown.
   */
  private _leaveItemTree(from: DropdownItem) {
    let root = from;
    for (let parent = this._parentItemOf(root); parent; parent = this._parentItemOf(root)) {
      root = parent;
    }
    this._closeAllSubmenus();
    this._setTabStop(root);
  }

  private _selectCurrentItem(opts: { close?: boolean } = {}) {
    const current = this._getCurrentItem();
    if (!current || current.disabled) return;
    if (current.hasSubmenu) {
      void this._openSubmenu(current, { focus: true });
    } else {
      this._activate(current, opts);
    }
  }

  /**
   * Selects the item for a key. A link is clicked instead, as the mouse would:
   * only a click makes the browser follow it, and `_onItemClick` selects it.
   */
  private _activate(item: DropdownItem, opts: { close?: boolean } = {}) {
    if (item._link) item._link.click();
    else this._selectItem(item, opts);
  }

  /** Returns whether the app let `select` through. */
  private _selectItem(item: DropdownItem, { close = false }: { close?: boolean } = {}): boolean {
    if (item.type === 'checkbox') {
      item.checked = !item.checked;
    } else if (item.type === 'radio') {
      // A radio can't be unchecked by selecting it again; the item unchecks
      // the rest of its group itself.
      item.checked = true;
    }
    // A click or Space on a checkable item keeps the menu open so the new
    // state is visible; Enter closes it like any other item.
    if (!close && item._checkable) {
      return item.dispatchEvent(new DropdownSelectEvent(item));
    }
    // Focus leaves the menu before the event: a listener may move it (a field to
    // rename), or open a dialog, which gives it back to the element that had it.
    const moved = this._restoreFocus();
    const returned = deepActiveElement();
    const isLink = Boolean(item._link);
    const accepted = item.dispatchEvent(new DropdownSelectEvent(item));
    // A canceled link still goes to its page, through the app's router.
    if (accepted || isLink) this.hide();
    // Kept open by the app: back to the item, unless the app moved focus.
    if (moved && this.open && deepActiveElement() === returned) this._setActiveItem(item);
    return accepted;
  }

  /**
   * Route `popover="auto"` light-dismiss through the same close path as every
   * other user-driven close (trigger click, Escape, item selection), so the
   * cancelable `hide` event fires for it too. Assigning `open` here directly
   * would fire it too late: the panel has already gone when `updated()` runs.
   *
   * The platform makes a popover's close non-cancelable (`beforetoggle` is only
   * cancelable when opening), so a vetoed `hide` is honored by putting the panel
   * back. `toggle` is the right hook for that: it is queued after the hide has
   * actually been applied, whereas during `beforetoggle` the panel is still
   * `:popover-open` and `showPopover()` would be a no-op the pending hide undoes.
   */
  private _onToggle = (e: Event) => {
    const toggleEvent = e as ToggleEvent;
    // Our own close path flips `open` before hiding the popover, so this guard
    // keeps it from emitting a second `hide` for the same close.
    if (toggleEvent.newState !== 'closed' || !this.open) return;
    // The hide that `willUpdate` makes to change the panel's type, shown again
    // since: not a light dismiss.
    if (this._panelEl?.matches(':popover-open')) return;

    if (this.dispatchEvent(new HideEvent())) {
      this._announced = true;
      this.open = false;
      return;
    }
    const panel = this._panelEl;
    if (panel?.isConnected) panel.showPopover();
  };

  override render() {
    return html`
      <div
        class="trigger"
        @click=${this._onTriggerClick}
        @keydown=${this._onTriggerKeyDown}
        @keyup=${this._onTriggerKeyUp}
        @contextmenu=${this._onContextMenu}
        @pointerdown=${this._onAreaPointerDown}
        @pointermove=${this._onAreaPointerMove}
        @pointerup=${this._onAreaPointerEnd}
        @pointercancel=${this._onAreaPointerEnd}
        @selectstart=${this._onAreaSelectStart}
        @select=${this._onSelect}
      >
        <slot
          name="trigger"
          @slotchange=${this._syncTrigger}
          @click=${this._onAreaClickCapture}
        ></slot>
      </div>
      <div
        popover=${this._manualPopover ? 'manual' : 'auto'}
        part="panel"
        @keydown=${this._onPanelKeyDown}
        @focusout=${this._onPanelFocusOut}
        @wheel=${this._onPanelWheel}
        @touchstart=${this._onPanelTouchStart}
        @touchmove=${this._onPanelTouchMove}
        @click=${this._onItemClick}
        @auxclick=${this._onItemAuxClick}
        @pointerover=${this._onPanelPointerOver}
        @pointermove=${this._onPanelPointerMove}
        @pointerout=${this._onPanelPointerOut}
        @toggle=${this._onToggle}
        @select=${this._onSelect}
      >
        <div class="header"><slot name="header"></slot></div>
        <div
          role="menu"
          @click=${this._onMenuClickCapture}
        >
          <slot @slotchange=${this._onMenuSlotChange}></slot>
        </div>
        <div class="footer"><slot name="footer"></slot></div>
      </div>
    `;
  }
}

// Types `addEventListener('select', …)` as `DropdownSelectEvent` on this element
// (the global event map can't be augmented for the colliding name `select`).
// See the SegmentedControl interface in segmented-control.ts for the full rationale and the gotchas.
export interface Dropdown {
  addEventListener<K extends keyof DropdownEventMap>(
    type: K,
    listener: (this: Dropdown, ev: DropdownEventMap[K]) => void,
    options?: boolean | AddEventListenerOptions,
  ): void;
  addEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject,
    options?: boolean | AddEventListenerOptions,
  ): void;
  removeEventListener<K extends keyof DropdownEventMap>(
    type: K,
    listener: (this: Dropdown, ev: DropdownEventMap[K]) => void,
    options?: boolean | EventListenerOptions,
  ): void;
  removeEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject,
    options?: boolean | EventListenerOptions,
  ): void;
}
