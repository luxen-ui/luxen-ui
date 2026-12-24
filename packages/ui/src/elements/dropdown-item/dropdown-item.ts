import { html, nothing, unsafeCSS, type PropertyValues } from 'lit';
import { LuxenElement } from '../../shared/luxen-element.js';
import { property, state } from 'lit/decorators.js';
import type { Placement } from '@floating-ui/dom';
import { PopoverController } from '../../shared/controllers/popover.js';
import { tagName } from '../../registry.js';
import hostStyles from '../../shared/styles/host.styles.js';
import menuPanelStyles from '../../shared/styles/menu-panel.styles.js';
import { html as staticHtml } from 'lit/static-html.js';
import { ariaKeyShortcuts, parseShortcut, type Combination } from '../../shared/shortcut.js';
import { staticTag } from '../../static-tag.js';
import kbdStyles from '../../shared/styles/kbd.styles.js';
import '../kbd/index.js';
import rawStyles from './dropdown-item.shadow.css?inline';
import { DropdownGroupItemsChangeEvent } from '../dropdown-group/events.js';
import type { DropdownSelectEvent } from '../dropdown/events.js';

const styles = unsafeCSS(rawStyles);

interface DropdownItemEventMap {
  select: DropdownSelectEvent;
}

export type DropdownItemType = 'normal' | 'checkbox' | 'radio';
export type DropdownItemVariant = 'destructive';
export type DropdownItemCheckPlacement = 'start' | 'end';

/**
 * @summary An action or an option of a dropdown menu.
 *
 * @slot - Label text.
 * @slot prefix - Leading content (e.g. icon). A `type="checkbox"` or `type="radio"` item ignores it unless `check-placement="end"` frees the leading column.
 * @slot suffix - Trailing content.
 * @slot submenu - Nested `l-dropdown-item` elements rendered in a submenu panel anchored to this item. Drop an `<hr>` between them for a separator, and wrap them in an `<l-dropdown-group>` to title a group of them.
 *
 * @csspart item - The row: the check mark, the prefix, the label, the suffix and the submenu chevron.
 * @csspart label - The wrapper of the label.
 * @csspart check - The check mark of a `type="checkbox"` or `type="radio"` item. It keeps its column when unchecked, hidden: `l-dropdown-item[checked]::part(check)` styles the checked one.
 * @csspart shortcut - The `l-kbd` that shows the keys of `shortcut`, after the suffix.
 * @csspart submenu - The floating submenu panel.
 *
 * @cssproperty [--color=var(--l-color-text-primary)] - Text color; `var(--l-color-text-danger)` on a `destructive` item. Not passed on to its submenu.
 *
 * @event select - Fired when the item is selected, or an item of its submenu. Bubbles. Cancelable: `preventDefault()` keeps the menu open; on an item with `href`, it stops the navigation instead, and the menu closes. Properties: `item: DropdownItem`, `value: string`.
 *
 * @customElement l-dropdown-item
 */
// oxlint-disable-next-line typescript/no-unsafe-declaration-merging -- typed addEventListener overloads merged below; no uninitialized properties.
export class DropdownItem extends LuxenElement {
  static override styles = [hostStyles, menuPanelStyles, kbdStyles, styles];

  private _submenuFloating = new PopoverController(this, {
    getTriggerElement: () => this,
    getFloatingElement: () => this._submenuEl,
    getArrowElement: () => null,
  });

  /** The value associated with this item. */
  @property()
  accessor value = '';

  /**
   * URL of the page the item goes to, which makes the row a real link: ⌘ or
   * Ctrl with a click, a middle click and the browser's own menu open it in a
   * new tab, without a `select` event. A `checkbox` or `radio` item and an item
   * with a submenu ignore it.
   */
  @property()
  accessor href = '';

  /** Disables the item. */
  @property({ type: Boolean, reflect: true })
  accessor disabled = false;

  /**
   * The type of item: `normal`, `checkbox`, or `radio`. `checkbox` is an
   * independent on/off item (`menuitemcheckbox`). `radio` is one choice among
   * the radio items of its group (`menuitemradio`), and checking it unchecks
   * the others: a group is the radio items of one `<l-dropdown-group>`, or of
   * the same menu level between the same separators (`<l-divider>`, `<hr>`).
   */
  @property()
  accessor type: DropdownItemType = 'normal';

  /** Visual variant. `destructive` renders the item in red, for a delete-style action. */
  @property({ reflect: true })
  accessor variant: DropdownItemVariant | undefined = undefined;

  /**
   * Whether the checkbox or radio item is checked. Checking a radio item
   * unchecks the other radio items of its group at once.
   */
  @property({ type: Boolean, reflect: true })
  get checked(): boolean {
    return this._checked;
  }
  set checked(value: boolean) {
    this._checked = value;
    // Native radio semantics: the rest of the group is unchecked in the same
    // task, so a select listener (or the next line of a script) already sees a
    // single checked item, and the last write wins.
    if (value && this._isRadio()) this._uncheckRadioPeers();
  }
  private _checked = false;

  /** Whether this item's submenu is open. Read it, or style it; managed by the parent `l-dropdown`. */
  @property({ type: Boolean, reflect: true, attribute: 'submenu-open' })
  accessor submenuOpen = false;

  /**
   * Which side of a `type="checkbox"` or `type="radio"` item carries the check mark. `start` (the
   * default) puts it in the leading column, where it takes the place of any
   * `prefix`. `end` moves it to the trailing edge, freeing that column so the
   * item can show its own icon alongside the state.
   */
  @property({ reflect: true, attribute: 'check-placement' })
  accessor checkPlacement: DropdownItemCheckPlacement = 'start';

  /**
   * Keys that select the item from anywhere on the page, menu open or closed,
   * except behind a modal dialog: its modifiers then its key, joined by `+`
   * (`Mod+Shift+D`). `Mod` is ⌘ on Apple platforms and Ctrl elsewhere; the
   * other modifiers are `Shift`, `Alt`, `Control` and `Meta`. Several
   * combinations are separated by a space. In a menu opened at a point or by
   * `trigger="contextmenu"`, they work only while it is open. Shown at the end
   * of the row as the platform writes it, and set as `aria-keyshortcuts`. An
   * item with a submenu ignores it.
   */
  @property()
  accessor shortcut = '';

  /** @internal The combinations of `shortcut`, `Mod` resolved for this platform. Read by `l-dropdown`. */
  get _shortcutCombinations(): Combination[] {
    return this._hasSubmenu ? [] : this._combos;
  }
  private _combos: Combination[] = [];

  @state()
  private accessor _hasSubmenu = false;

  /** @internal Whether the item carries a checked state: a `checkbox` or `radio` item. */
  get _checkable(): boolean {
    return this.type === 'checkbox' || this.type === 'radio';
  }

  /** @internal The row when it is a link the user can follow, else null. Clicked by `l-dropdown`. */
  get _link(): HTMLAnchorElement | null {
    return this.shadowRoot?.querySelector<HTMLAnchorElement>('.item[href]') ?? null;
  }

  /** Whether this item has nested `slot="submenu"` items. */
  get hasSubmenu(): boolean {
    return this._hasSubmenu;
  }

  override connectedCallback() {
    super.connectedCallback();
    // The host is a generic wrapper between the `role="menu"` panel and the
    // `role="menuitem"` row in its shadow root; `none` removes it from the
    // accessibility tree so the menu owns its menuitems directly (ARIA
    // required-owned-elements). The inner row keeps its menuitem role.
    // Guard preserves a consumer-set role.
    if (!this.hasAttribute('role')) this.setAttribute('role', 'none');
    this.addEventListener('items-change', this._onGroupItemsChange);
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    // The browser closes a popover that leaves the page.
    this.submenuOpen = false;
    const panel = this._submenuEl;
    if (panel?.matches(':popover-open')) panel.hidePopover();
  }

  private get _submenuEl(): HTMLElement | null {
    return this.shadowRoot?.querySelector<HTMLElement>('.submenu') ?? null;
  }

  /** Returns the text label of this item (excludes nested submenu items). */
  getTextLabel(): string {
    const slot = this.shadowRoot?.querySelector<HTMLSlotElement>('slot:not([name])');
    const text = slot
      ? slot
          .assignedNodes({ flatten: true })
          .map((node) => node.textContent ?? '')
          .join('')
      : (this.textContent ?? '');
    return text.replace(/\s+/g, ' ').trim();
  }

  /** @internal Every item of this item's submenu, disabled ones and those of its groups included. */
  _allSubmenuItems(): DropdownItem[] {
    const slot = this.shadowRoot?.querySelector<HTMLSlotElement>('slot[name="submenu"]');
    return levelItems(slot?.assignedElements({ flatten: true }) ?? []);
  }

  /** @internal The enabled items of this item's submenu, those of its groups included. */
  getSubmenuItems(): DropdownItem[] {
    return this._allSubmenuItems().filter((el) => !el.disabled);
  }

  /** @internal Opens this item's submenu panel. No-op without submenu items. */
  openSubmenu() {
    if (!this._hasSubmenu || this.disabled || this.submenuOpen) return;
    this.submenuOpen = true;
  }

  /** @internal Closes this item's submenu panel, including any open nested submenus. */
  closeSubmenu() {
    for (const child of this._allSubmenuItems()) child.closeSubmenu();
    if (this.submenuOpen) this.submenuOpen = false;
  }

  /**
   * The other radio items of this item's group: the `type="radio"` items of
   * the same parent and slot up to the nearest separator on each side — the
   * APG's separator-delimited group. An `l-dropdown-group` holds a group of
   * its own: its items are siblings of each other only, and the group bounds
   * the loose items next to it.
   */
  private _radioGroupPeers(): DropdownItem[] {
    const item = tagName('dropdown-item');
    const boundaries = new Set(['hr', tagName('divider'), tagName('dropdown-group')]);
    const peers: DropdownItem[] = [];
    for (const step of ['previousElementSibling', 'nextElementSibling'] as const) {
      for (let el = this[step]; el; el = el[step]) {
        if (el.slot !== this.slot) continue;
        if (boundaries.has(el.localName)) break;
        if (el.localName === item && (el as DropdownItem).type === 'radio') {
          peers.push(el as DropdownItem);
        }
      }
    }
    return peers;
  }

  /**
   * Whether this is a radio item. While the element upgrades, its attributes
   * arrive one by one, and `checked` may come before `type`: the attribute
   * stands in for the property until the first update.
   */
  private _isRadio(): boolean {
    return this.type === 'radio' || (!this.hasUpdated && this.getAttribute('type') === 'radio');
  }

  /** @internal Unchecks the other radio items of this item's group. */
  _uncheckRadioPeers() {
    for (const peer of this._radioGroupPeers()) {
      if (peer.checked) peer.checked = false;
    }
  }

  override willUpdate(changed: PropertyValues<this>) {
    // Lit sets a property to null when its attribute is removed.
    if (changed.has('shortcut')) this._combos = parseShortcut(this.shortcut ?? '');
    // A checked item turned into a radio later on. The first update is left
    // out: there, the checked setter has already settled the group.
    if (this.hasUpdated && changed.has('type') && this.type === 'radio' && this.checked) {
      this._uncheckRadioPeers();
    }
  }

  override updated(changed: PropertyValues<this>) {
    if (changed.has('disabled') && this.disabled && this.submenuOpen) {
      // Focus in the submenu would go down with it.
      const active = (this.getRootNode() as Document | ShadowRoot).activeElement;
      if (active !== this && this.contains(active)) {
        this.shadowRoot!.querySelector<HTMLElement>('.item')?.focus();
      }
      queueMicrotask(() => this.closeSubmenu());
    }
    if (changed.has('submenuOpen')) {
      void this._handleSubmenuOpenChange();
    }
  }

  private async _handleSubmenuOpenChange() {
    const panel = this._submenuEl;
    if (!panel) return;

    const isRTL = getComputedStyle(this).direction === 'rtl';
    const posOpts = {
      placement: (isRTL ? 'left-start' : 'right-start') as Placement,
      distance: 0,
      // Pull the panel up by its own padding so its first item lines up with this item.
      skidding: -parseFloat(getComputedStyle(panel).paddingTop || '0'),
      fitViewport: true,
      coverReference: true,
    };

    if (this.submenuOpen) {
      if (!this.isConnected) return;
      panel.showPopover();
      await this._submenuFloating.updatePosition(posOpts);
      if (!this.submenuOpen) return;
      void this._submenuFloating.animateShow(panel);
      this._submenuFloating.startPositioning(posOpts);
    } else {
      if (!panel.matches(':popover-open')) return;
      this._submenuFloating.stopPositioning();
      if (!(await this._submenuFloating.animateHide(panel)) || this.submenuOpen) return;
      if (panel.matches(':popover-open')) panel.hidePopover();
    }
  }

  private _renderCheck() {
    // The glyph is the --l-icon-check mask painted on the span itself
    // (dropdown-item.shadow.css): it keeps its 16px column whether checked or not.
    return html`<span
      class="check"
      part="check"
      aria-hidden="true"
    ></span>`;
  }

  private _onSubmenuSlotChange = () => this._syncSubmenu();

  /** A group of this item's submenu gained or lost items. */
  private _onGroupItemsChange = (e: Event) => {
    if ((e.target as Element).parentElement === this) this._syncSubmenu();
  };

  /** Recounts the submenu's items, those of its groups included. */
  private _syncSubmenu() {
    const items = this._allSubmenuItems();
    this._hasSubmenu = items.length > 0;
    if (!this._hasSubmenu) this.submenuOpen = false;
    settleRadioGroups(items);
    // `l-dropdown` puts focus back when the focused item was removed.
    this.dispatchEvent(new DropdownGroupItemsChangeEvent());
  }

  override render() {
    const isCheckbox = this.type === 'checkbox';
    const isRadio = this.type === 'radio';
    const checkable = this._checkable;
    const leadingCheck = checkable && this.checkPlacement === 'start';
    const combos = this._shortcutCombinations;
    const kbd = staticTag('kbd');
    const linked = this.href && !checkable && !this._hasSubmenu && !this.disabled;

    // An `<a>` without `href` is a plain box, like a `<div>`. One tag for every
    // item, so an item that gains or loses its link keeps its row, and focus.
    return html`
      <a
        class="item"
        part="item"
        href=${linked ? this.href : nothing}
        role=${isCheckbox ? 'menuitemcheckbox' : isRadio ? 'menuitemradio' : 'menuitem'}
        aria-checked=${checkable ? String(this.checked) : nothing}
        aria-disabled=${this.disabled ? 'true' : nothing}
        aria-haspopup=${this._hasSubmenu ? 'menu' : nothing}
        aria-expanded=${this._hasSubmenu ? String(this.submenuOpen) : nothing}
        aria-controls=${this._hasSubmenu ? 'submenu' : nothing}
        aria-keyshortcuts=${ariaKeyShortcuts(combos) || nothing}
        tabindex="-1"
      >
        <!-- The check owns the leading column by default, which is why a
             checkbox or radio item has no room for a prefix there. Moving it to the
             trailing edge frees that column, so an item can carry its own icon
             and still show whether it is on — a theme row with a sun/moon, a
             Show-grid row with a grid glyph. The aria-checked above is what
             assistive tech reads, and it is unaffected by where the mark sits.
             (No backticks in this comment: it lives inside a template literal.) -->
        ${leadingCheck ? this._renderCheck() : nothing}
        ${leadingCheck ? nothing : html`<slot name="prefix"></slot>`}
        <span
          class="label"
          part="label"
          id="label"
          ><slot></slot
        ></span>
        <slot name="suffix"></slot>
        ${
          combos.length
            ? // Hidden from the item's name: `aria-keyshortcuts` gives the keys.
              staticHtml`<${kbd}
                class="shortcut"
                part="shortcut"
                shortcut=${this.shortcut}
                aria-hidden="true"
              ></${kbd}>`
            : nothing
        }
        ${checkable && this.checkPlacement === 'end' ? this._renderCheck() : nothing}
        ${
          this._hasSubmenu
            ? html`<span
                class="submenu-indicator"
                aria-hidden="true"
              ></span>`
            : nothing
        }
      </a>
      <div
        class="submenu"
        part="submenu"
        id="submenu"
        popover="manual"
        role="menu"
        aria-labelledby="label"
      >
        <slot
          name="submenu"
          @slotchange=${this._onSubmenuSlotChange}
        ></slot>
      </div>
    `;
  }
}

// Typed addEventListener for the colliding `select` name.
export interface DropdownItem {
  addEventListener<K extends keyof DropdownItemEventMap>(
    type: K,
    listener: (this: DropdownItem, ev: DropdownItemEventMap[K]) => void,
    options?: boolean | AddEventListenerOptions,
  ): void;
  addEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject,
    options?: boolean | AddEventListenerOptions,
  ): void;
  removeEventListener<K extends keyof DropdownItemEventMap>(
    type: K,
    listener: (this: DropdownItem, ev: DropdownItemEventMap[K]) => void,
    options?: boolean | EventListenerOptions,
  ): void;
  removeEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject,
    options?: boolean | EventListenerOptions,
  ): void;
}

/**
 * Leaves at most one checked radio per group among the items of one menu level:
 * the last one, as with native radios. Run when the level changes shape, since
 * an item moved in or a separator removed can put two checked radios in one
 * group without either `checked` changing.
 */
export function settleRadioGroups(items: DropdownItem[]) {
  for (let i = items.length - 1; i >= 0; i--) {
    const item = items[i];
    if (item.type === 'radio' && item.checked) item._uncheckRadioPeers();
  }
}

/**
 * The `l-dropdown-item` elements of one menu level, in document order, from the
 * elements slotted into it: the items themselves, and the items of each
 * `l-dropdown-group`, one level down.
 */
export function levelItems(elements: Element[]): DropdownItem[] {
  const item = tagName('dropdown-item');
  const group = tagName('dropdown-group');
  const items: DropdownItem[] = [];
  for (const el of elements) {
    if (el.localName === item) items.push(el as DropdownItem);
    else if (el.localName === group) {
      for (const child of el.children) {
        if (child.localName === item) items.push(child as DropdownItem);
      }
    }
  }
  return items;
}

/**
 * The item whose submenu holds `item`, past the `l-dropdown-group` that may
 * stand between them; null for an item of the root level.
 */
export function parentItemOf(item: Element): DropdownItem | null {
  let parent = item.parentElement;
  if (parent?.localName === tagName('dropdown-group')) parent = parent.parentElement;
  return parent?.localName === tagName('dropdown-item') ? (parent as DropdownItem) : null;
}
