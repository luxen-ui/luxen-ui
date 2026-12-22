import { html, unsafeCSS, type PropertyValues } from 'lit';
import type { VirtualElement } from '@floating-ui/dom';
import { LuxenElement } from '../../shared/luxen-element.js';
import { property } from 'lit/decorators.js';
import type { Placement } from '../../shared/placement.js';
import { PopoverController } from '../../shared/controllers/popover.js';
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
import rawStyles from './dropdown.css?inline';
import { DropdownSelectEvent } from './events.js';
export { DropdownSelectEvent } from './events.js';

const styles = unsafeCSS(rawStyles);

export type { Placement };

/** Keys that decide nothing on their own — pressing one must not drop a pending hover. */
const MODIFIER_KEYS = new Set(['Shift', 'Control', 'Alt', 'AltGraph', 'Meta']);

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

/**
 * @summary A menu of actions or options that opens from a button, or at the pointer as a context menu.
 *
 * A dropdown menu anchored to a trigger element, or opened as a context menu
 * at the pointer.
 *
 * @slot trigger - The element that opens the menu: a button, or with `trigger="contextmenu"` the area that opens it on a right-click.
 * @slot header - Optional content rendered above the menu items (e.g. a user profile row). Use an `<l-divider>` (or `<hr>`) after it to separate from items.
 * @slot - Menu content (`l-dropdown-item` elements). Drop an `<l-divider>` (or `<hr>`) between items to render a section separator, and wrap items in an `<l-dropdown-group label="…">` to title a group of them. Nest items with `slot="submenu"` inside an item to create a submenu.
 * @slot footer - Optional content rendered below the menu items (e.g. a version label or shortcut row). Use an `<l-divider>` (or `<hr>`) before it to separate from items.
 *
 * @csspart panel - The floating menu container.
 *
 * @cssproperty --background - Panel background color. Default `var(--l-color-surface-overlay)`.
 * @cssproperty --border-radius - Panel border radius. Default `var(--l-popover-border-radius)` (6px).
 * @cssproperty --padding - Panel inner padding. Default `var(--l-popover-padding)` (0.25rem). Slotted `<l-divider>` elements bleed by this amount on each side to span the panel edges.
 * @cssproperty --shadow - Panel box shadow. Default `var(--l-popover-shadow)`.
 * @cssproperty --min-width - Smallest width of the panel and its submenus. Default `10rem`. `min-width="trigger"` replaces it with the trigger's width.
 * @cssproperty --show-duration - Show animation duration. Default `150ms`.
 * @cssproperty --hide-duration - Hide animation duration. Default `100ms`.
 *
 * @event show - Fired before the dropdown opens. Cancelable.
 * @event after-show - Fired after the open animation completes.
 * @event hide - Fired before the dropdown closes. Cancelable.
 * @event after-hide - Fired after the close animation completes.
 * @event select - Fired when an item is selected, including items nested in submenus. Bubbles. Properties: `item: DropdownItem`.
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
  /** How the next open moves focus into the menu, when it opens away from its trigger. */
  private _focusOnOpen: 'pointer' | 'keyboard' | null = null;
  /** Set by `_openAt` for the update it causes, so `willUpdate` keeps its anchor. */
  private _opening = false;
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
    return (slot?.assignedElements()[0] as HTMLElement) ?? null;
  }

  private get _panelEl(): HTMLElement | null {
    return this.shadowRoot!.querySelector<HTMLElement>('[popover]');
  }

  /** The enabled items of the root level, those of its `l-dropdown-group` elements included. */
  private _getItems(): DropdownItem[] {
    return this._getAllItems().filter((el) => !el.disabled);
  }

  /** Every item of the root level, disabled ones and those of its groups included. */
  private _getAllItems(): DropdownItem[] {
    const menuSlot = this.shadowRoot!.querySelector<HTMLSlotElement>('slot:not([name])');
    if (!menuSlot) return [];
    return levelItems(menuSlot.assignedElements());
  }

  /** Every item in the menu tree, submenu items included (light-DOM descendants). */
  private _getAllItemsDeep(): DropdownItem[] {
    return [...this.querySelectorAll<DropdownItem>(tagName('dropdown-item'))];
  }

  /** The enabled items of the menu level `item` belongs to (its siblings, itself included). */
  private _levelItemsOf(item: DropdownItem): DropdownItem[] {
    return parentItemOf(item)?.getSubmenuItems() ?? this._getItems();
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
    this._openAt(point ? { ref: pointAnchor(point), point: true } : null, 'pointer');
  }

  /** Closes the menu. Does nothing when a listener cancels the `hide` event. */
  hide() {
    if (!this.open) return;
    if (this.dispatchEvent(new HideEvent())) this.open = false;
  }

  /** Opens the menu when it is closed, closes it when it is open. */
  toggle() {
    if (this.open) this.hide();
    else this.show();
  }

  private _openAt(
    anchor: { ref: VirtualElement; point: boolean } | null,
    focus: 'pointer' | 'keyboard',
  ) {
    if (this.open || this.disabled) return;
    if (!this.dispatchEvent(new ShowEvent())) return;
    this._anchor = anchor;
    this._returnFocus = anchor ? deepActiveElement() : null;
    this._focusOnOpen = anchor ? focus : null;
    this._opening = true;
    this.open = true;
  }

  /**
   * Focus back to the trigger, or to the element that had it when the menu
   * opened elsewhere. When that was the page itself (a right-click on text
   * moves focus to `<body>`), focus leaves the closed menu for the page: some
   * browsers would keep it on a hidden item.
   */
  private _restoreFocus() {
    const target = this._anchor ? this._returnFocus : this._triggerEl;
    if (target && target !== document.body && target.isConnected) {
      target.focus();
      return;
    }
    // `:focus-within` on the host is not reliable here: Safari does not match
    // it while focus is in an item's shadow root.
    const active = (this.getRootNode() as Document | ShadowRoot).activeElement;
    if (active && (active === this || this.contains(active))) deepActiveElement()?.blur();
  }

  // --- Lifecycle ---

  override connectedCallback() {
    super.connectedCallback();
    this.addEventListener('items-change', this._onGroupItemsChange);
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this._cancelHoverIntent({ forget: true });
    this._cancelLongPress();
    this._listenForDismiss(false);
  }

  override willUpdate(changed: PropertyValues<this>) {
    if (changed.has('open') && this.open) {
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
    if (changed.has('trigger') && changed.get('trigger') !== undefined) {
      this._onTriggerSlotChange();
    }
    // `open` reads as changed on the first update even when it stays false. A
    // menu that was never opened has nothing to close — running the close path
    // there would fire a stray `after-hide` and call into items that may not be
    // upgraded yet (l-dropdown defined before l-dropdown-item), which throws.
    // React to real transitions only.
    const wasOpen = changed.get('open');
    if (changed.has('open') && (this.open || wasOpen !== undefined)) {
      void this._handleOpenChange();
    }
  }

  // --- Open/Close ---

  private async _handleOpenChange() {
    const panel = this._panelEl;
    if (!panel) return;

    const posOpts = {
      placement: this.placement,
      // A point opens the panel with its corner on it, the way a context menu does.
      distance: this._anchor?.point ? 0 : this.distance,
      // Away from the trigger there is no trigger width to match.
      minWidth: this._anchor ? undefined : this.minWidth,
      fitViewport: true,
    };
    const isButton = this.trigger !== 'contextmenu';

    if (this.open) {
      panel.showPopover();
      this._listenForDismiss(panel.popover === 'manual');
      await this._floating.updatePosition(posOpts);
      if (!this.open) return;
      const focus = this._focusOnOpen;
      this._focusOnOpen = null;
      if (focus) {
        const first = this._getItems()[0];
        if (first) this._setActiveItem(first, { focusVisible: focus === 'keyboard' });
      }
      await this._floating.animateShow(panel);
      this._floating.startPositioning(posOpts);
      if (isButton) this._triggerEl?.setAttribute('aria-expanded', 'true');
      this.dispatchEvent(new AfterShowEvent());
    } else {
      this._listenForDismiss(false);
      this._floating.stopPositioning();
      this._closeAllSubmenus();
      if (isButton) this._triggerEl?.setAttribute('aria-expanded', 'false');
      if (!(await this._floating.animateHide(panel))) return;
      if (panel.matches(':popover-open')) panel.hidePopover();
      this.dispatchEvent(new AfterHideEvent());
    }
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
    for (const sibling of this._levelItemsOf(item)) {
      if (sibling === item) continue;
      if (sibling.contains(document.activeElement)) stealsFocus = true;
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
    const itemEl = item.shadowRoot!.querySelector<HTMLElement>('.item');
    if (!itemEl) return null;
    for (const i of this._getAllItemsDeep()) {
      i.shadowRoot!.querySelector<HTMLElement>('.item')?.setAttribute('tabindex', '-1');
    }
    itemEl.setAttribute('tabindex', '0');
    return itemEl;
  }

  private _setActiveItem(item: DropdownItem, focusOptions?: FocusOptions) {
    const itemEl = this._setTabStop(item);
    if (!itemEl) return;
    itemEl.focus(focusOptions);

    // APG: moving focus within a level collapses any sibling's open submenu, so
    // an unfocused parent never keeps aria-expanded="true". The active item's
    // own submenu (one level down) is untouched — `item` is not its own sibling.
    for (const sibling of this._levelItemsOf(item)) {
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

  private _getCurrentItem(): DropdownItem | null {
    return (
      this._getAllItemsDeep().find((item) => {
        const el = item.shadowRoot!.querySelector<HTMLElement>('.item');
        return el?.getAttribute('tabindex') === '0' && item.shadowRoot!.activeElement === el;
      }) ?? null
    );
  }

  private _focusNextItem() {
    const items = this._currentLevelItems();
    const current = this._getCurrentItem();
    const index = current ? items.indexOf(current) : -1;
    const next = items[(index + 1) % items.length];
    if (next) this._setActiveItem(next);
  }

  private _focusPreviousItem() {
    const items = this._currentLevelItems();
    const current = this._getCurrentItem();
    const index = current ? items.indexOf(current) : 0;
    const prev = items[(index - 1 + items.length) % items.length];
    if (prev) this._setActiveItem(prev);
  }

  // --- Typeahead ---

  private _handleTypeahead(key: string) {
    clearTimeout(this._typeaheadTimeout);
    this._typeaheadBuffer += key.toLowerCase();
    this._typeaheadTimeout = window.setTimeout(() => {
      this._typeaheadBuffer = '';
    }, 500);

    const items = this._currentLevelItems();
    const match = items.find((item) =>
      item.getTextLabel().toLowerCase().startsWith(this._typeaheadBuffer),
    );
    if (match) this._setActiveItem(match);
  }

  // --- Event handlers ---

  /**
   * Expose menu-button semantics on whatever element is slotted as the trigger,
   * and give the root `role="menu"` panel an accessible name derived from it.
   * Runs on initial assignment and on any runtime trigger swap.
   */
  private _onTriggerSlotChange = () => {
    const trigger = this._triggerEl;
    if (!trigger) return;
    const menu = this.shadowRoot?.querySelector<HTMLElement>('[role="menu"]');

    if (this.trigger === 'contextmenu') {
      // An area (a table, a list) is not a menu button: it keeps its own role
      // and states. Its `aria-label`, if any, names the menu; its text would
      // be the whole area's.
      trigger.removeAttribute('aria-haspopup');
      trigger.removeAttribute('aria-expanded');
      const name = trigger.getAttribute('aria-label');
      if (name) menu?.setAttribute('aria-label', name);
      else menu?.removeAttribute('aria-label');
      return;
    }

    trigger.setAttribute('aria-haspopup', 'menu');
    trigger.setAttribute('aria-expanded', String(this.open));

    // Cross-shadow aria-labelledby to the trigger is impossible, so copy its
    // accessible name onto the menu as a plain aria-label.
    const name = trigger.getAttribute('aria-label') ?? trigger.textContent?.trim() ?? '';
    if (menu && name) menu.setAttribute('aria-label', name);
  };

  private _onTriggerClick = (e: MouseEvent) => {
    if (this.disabled || this.trigger === 'contextmenu') return;
    // The pointerdown that produced this click already light-dismissed the panel:
    // `open` still reads true, but the panel has left the top layer and the
    // queued `toggle` owns the close (and its `hide` event). Closing here too
    // would emit a second one. A keyboard activation never gets here — no
    // light-dismiss, so the panel is still open.
    if (this.open && !this._panelEl?.matches(':popover-open')) return;
    this.toggle();
    // Space/Enter on a native button dispatches click with detail=0; focus the
    // first item so the menu is keyboard-navigable immediately on open.
    if (this.open && e.detail === 0) {
      requestAnimationFrame(() => this._focusFirstItem());
    }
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
      this.show();
      requestAnimationFrame(() => this._focusFirstItem());
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      this.show();
      requestAnimationFrame(() => this._focusLastItem());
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
      keyboard ? 'keyboard' : 'pointer',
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
    if (!MODIFIER_KEYS.has(e.key)) this._cancelHoverIntent();
    if (e.key === 'Tab') this._noteTab();
    // Focus is on a control of the `header` or `footer` slot (a link, a
    // button, a field): the menu keys are not ours there. Enter and Space must
    // reach the control, and a typed letter must not be read as typeahead.
    // Escape still closes, and the vertical arrows step back into the items —
    // unless the control uses them itself (a caret to move, a value to step) or
    // has already handled the key.
    if (!this._itemFromEvent(e)) {
      if (e.defaultPrevented) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        this.hide();
        this._restoreFocus();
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
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        this._focusNextItem();
        break;
      case 'ArrowUp':
        e.preventDefault();
        this._focusPreviousItem();
        break;
      case 'Home':
        e.preventDefault();
        this._focusFirstItem(this._currentLevelItems());
        break;
      case 'End':
        e.preventDefault();
        this._focusLastItem(this._currentLevelItems());
        break;
      case 'ArrowRight': {
        const current = this._getCurrentItem();
        if (current?.hasSubmenu) {
          e.preventDefault();
          void this._openSubmenu(current, { focus: true });
        }
        break;
      }
      case 'ArrowLeft': {
        const parentItem = this._parentItemOf(this._getCurrentItem());
        if (parentItem) {
          e.preventDefault();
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
          this._restoreFocus();
        }
        break;
      }
      // Tab is not handled here: focus moves on naturally, and the menu closes
      // once it has left the panel — see `_onPanelFocusOut`.
      case 'Enter':
      case ' ':
        e.preventDefault();
        // APG: Enter activates the item and closes the menu; Space checks a
        // checkbox or radio item and leaves the menu open.
        this._selectCurrentItem({ close: e.key === 'Enter' });
        break;
      default:
        if (e.key.length === 1 && !e.ctrlKey && !e.metaKey) {
          this._handleTypeahead(e.key);
        }
    }
  };

  private _onItemClick = (e: Event) => {
    const item = this._itemFromEvent(e);
    if (!item || item.disabled) return;
    if (item.hasSubmenu) {
      // A parent item toggles its submenu instead of selecting
      this._cancelHoverIntent();
      if (item.submenuOpen) item.closeSubmenu();
      else void this._openSubmenu(item);
      return;
    }
    this._selectItem(item);
  };

  /** Open submenus on hover after a short intent delay; hovering a sibling closes them. */
  private _onPanelPointerOver = (e: PointerEvent) => {
    // Touch taps fire pointerover too — they must only toggle via click,
    // or the hover timer would reopen a submenu the tap just closed.
    if (e.pointerType !== 'mouse') return;
    const item = this._itemFromEvent(e);
    if (item === this._hoverItem) return;
    this._cancelHoverIntent();
    this._hoverItem = item;
    if (!item || item.disabled) return;
    this._hoverTimer = window.setTimeout(() => {
      void this._openSubmenu(item);
    }, 100);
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

  private _onMenuSlotChange = () => {
    settleRadioGroups(this._getAllItems());
  };

  /** A group of the root level gained or lost items: settle its radios again. */
  private _onGroupItemsChange = (e: Event) => {
    if ((e.target as Element).parentElement === this) this._onMenuSlotChange();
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
    if (!(to instanceof Node) || !this.contains(to) || this._triggerEl?.contains(to)) {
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
    if (!current) return;
    if (current.hasSubmenu) {
      void this._openSubmenu(current, { focus: true });
    } else {
      this._selectItem(current, opts);
    }
  }

  private _selectItem(item: DropdownItem, { close = false }: { close?: boolean } = {}) {
    if (item.type === 'checkbox') {
      item.checked = !item.checked;
    } else if (item.type === 'radio') {
      // A radio can't be unchecked by selecting it again; the item unchecks
      // the rest of its group itself.
      item.checked = true;
    }
    this.dispatchEvent(new DropdownSelectEvent(item));
    // A click or Space on a checkable item keeps the menu open so the new
    // state is visible; Enter closes it like any other item.
    if (close || !item._checkable) {
      this.hide();
      this._restoreFocus();
    }
  }

  /**
   * Route `popover="auto"` light-dismiss through the same close path as every
   * other user-driven close (trigger click, Escape, item selection), so the
   * cancelable `hide` event fires for it too. Assigning `open` here directly
   * would skip it and desync anything a consumer syncs on `hide`.
   *
   * Driving `open` as a property or attribute still closes the menu with only
   * `after-hide` — `l-dialog` mediates that path from `updated()`, this element
   * does not. A gap worth closing on its own.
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
      >
        <slot
          name="trigger"
          @slotchange=${this._onTriggerSlotChange}
          @click=${this._onAreaClickCapture}
        ></slot>
      </div>
      <div
        popover=${this._manualPopover ? 'manual' : 'auto'}
        part="panel"
        @keydown=${this._onPanelKeyDown}
        @focusout=${this._onPanelFocusOut}
        @click=${this._onItemClick}
        @pointerover=${this._onPanelPointerOver}
        @pointerout=${this._onPanelPointerOut}
        @toggle=${this._onToggle}
      >
        <slot name="header"></slot>
        <div role="menu">
          <slot @slotchange=${this._onMenuSlotChange}></slot>
        </div>
        <slot name="footer"></slot>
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
