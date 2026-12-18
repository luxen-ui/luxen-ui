import { html, unsafeCSS, type PropertyValues } from 'lit';
import { LuxenElement } from '../../shared/luxen-element.js';
import { property } from 'lit/decorators.js';
import type { Placement } from '../../shared/placement.js';
import { PopoverController } from '../../shared/controllers/popover.js';
import { tagName } from '../../registry.js';
import {
  describeBySectionLabels,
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
 * A dropdown menu anchored to a trigger element.
 *
 * @slot trigger - The element that triggers the dropdown.
 * @slot header - Optional content rendered above the menu items (e.g. a user profile row). Use an `<l-divider>` (or `<hr>`) after it to separate from items.
 * @slot - Menu content (`l-dropdown-item` elements). Drop an `<l-divider>` (or `<hr>`) between items to render a section separator, or an `<l-dropdown-label>` to caption a group of items. Nest items with `slot="submenu"` inside an item to create a submenu.
 * @slot footer - Optional content rendered below the menu items (e.g. a version label or shortcut row). Use an `<l-divider>` (or `<hr>`) before it to separate from items.
 *
 * @csspart panel - The floating menu container.
 *
 * @cssproperty --background - Panel background color. Default `var(--l-color-surface-overlay)`.
 * @cssproperty --border-radius - Panel border radius. Default `var(--l-popover-border-radius)` (6px).
 * @cssproperty --padding - Panel inner padding. Default `var(--l-popover-padding)` (0.25rem). Slotted `<l-divider>` elements bleed by this amount on each side to span the panel edges.
 * @cssproperty --shadow - Panel box shadow. Default `var(--l-popover-shadow)`.
 * @cssproperty --show-duration - Show animation duration. Default `150ms`.
 * @cssproperty --hide-duration - Hide animation duration. Default `150ms`.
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
  });

  private _typeaheadBuffer = '';
  private _typeaheadTimeout = 0;

  /** Whether the dropdown is open. */
  @property({ type: Boolean, reflect: true })
  accessor open = false;

  /** Preferred placement of the panel. */
  @property()
  accessor placement: Placement = 'bottom-start';

  /** Distance in pixels from the trigger. */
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

  private get _triggerEl(): HTMLElement | null {
    const slot = this.shadowRoot!.querySelector<HTMLSlotElement>('.trigger slot');
    return (slot?.assignedElements()[0] as HTMLElement) ?? null;
  }

  private get _panelEl(): HTMLElement | null {
    return this.shadowRoot!.querySelector<HTMLElement>('[popover]');
  }

  private _getItems(): DropdownItem[] {
    const menuSlot = this.shadowRoot!.querySelector<HTMLSlotElement>('slot:not([name])');
    if (!menuSlot) return [];
    return (menuSlot.assignedElements() as DropdownItem[]).filter(
      (el) => el.tagName === tagName('dropdown-item').toUpperCase() && !el.disabled,
    );
  }

  private _getAllItems(): DropdownItem[] {
    const menuSlot = this.shadowRoot!.querySelector<HTMLSlotElement>('slot:not([name])');
    if (!menuSlot) return [];
    return (menuSlot.assignedElements() as DropdownItem[]).filter(
      (el) => el.tagName === tagName('dropdown-item').toUpperCase(),
    );
  }

  /** Every item in the menu tree, submenu items included (light-DOM descendants). */
  private _getAllItemsDeep(): DropdownItem[] {
    return [...this.querySelectorAll<DropdownItem>(tagName('dropdown-item'))];
  }

  /** The enabled items of the menu level `item` belongs to (its siblings, itself included). */
  private _levelItemsOf(item: DropdownItem): DropdownItem[] {
    const parent = item.parentElement;
    if (parent && parent.tagName === tagName('dropdown-item').toUpperCase()) {
      return (parent as DropdownItem).getSubmenuItems();
    }
    return this._getItems();
  }

  /** The parent item whose submenu contains `item`, or null at the root level. */
  private _parentItemOf(item: DropdownItem | null): DropdownItem | null {
    const parent = item?.parentElement;
    if (parent && parent.tagName === tagName('dropdown-item').toUpperCase()) {
      return parent as DropdownItem;
    }
    return null;
  }

  /** The enabled items of the level that currently holds focus (root level as fallback). */
  private _currentLevelItems(): DropdownItem[] {
    const current = this._getCurrentItem();
    return current ? this._levelItemsOf(current) : this._getItems();
  }

  // --- Public API ---

  /** Opens the menu. Does nothing when the dropdown is disabled or already open, or when a listener cancels the `show` event. */
  show() {
    if (this.open || this.disabled) return;
    if (this.dispatchEvent(new ShowEvent())) this.open = true;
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

  // --- Lifecycle ---

  override disconnectedCallback() {
    super.disconnectedCallback();
    this._cancelHoverIntent({ forget: true });
  }

  override updated(changed: PropertyValues<this>) {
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
      distance: this.distance,
      minWidth: this.minWidth,
      fitViewport: true,
    };

    if (this.open) {
      panel.showPopover();
      await this._floating.updatePosition(posOpts);
      if (!this.open) return;
      await this._floating.animateShow(panel);
      this._floating.startPositioning(posOpts);
      this._triggerEl?.setAttribute('aria-expanded', 'true');
      this.dispatchEvent(new AfterShowEvent());
    } else {
      this._floating.stopPositioning();
      this._closeAllSubmenus();
      this._triggerEl?.setAttribute('aria-expanded', 'false');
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
    trigger.setAttribute('aria-haspopup', 'menu');
    trigger.setAttribute('aria-expanded', String(this.open));

    // Cross-shadow aria-labelledby to the trigger is impossible, so copy its
    // accessible name onto the menu as a plain aria-label.
    const name = trigger.getAttribute('aria-label') ?? trigger.textContent?.trim() ?? '';
    const menu = this.shadowRoot?.querySelector<HTMLElement>('[role="menu"]');
    if (menu && name) menu.setAttribute('aria-label', name);
  };

  private _onTriggerClick = (e: MouseEvent) => {
    if (this.disabled) return;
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
        this._triggerEl?.focus();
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
          this._triggerEl?.focus();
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

  private _onMenuSlotChange = (e: Event) => {
    settleRadioGroups(this._getAllItems());
    describeBySectionLabels((e.target as HTMLSlotElement).assignedElements());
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
      this._triggerEl?.focus();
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
      >
        <slot
          name="trigger"
          @slotchange=${this._onTriggerSlotChange}
        ></slot>
      </div>
      <div
        popover="auto"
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
// See the Tabs interface in tabs.ts for the full rationale and the gotchas.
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
