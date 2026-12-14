import { html, nothing, unsafeCSS, type PropertyValues } from 'lit';
import { LuxenElement } from '../../shared/luxen-element.js';
import { property, state } from 'lit/decorators.js';
import type { Placement } from '@floating-ui/dom';
import { PopoverController } from '../../shared/controllers/popover.js';
import { tagName } from '../../registry.js';
import hostStyles from '../../shared/styles/host.styles.js';
import menuPanelStyles from '../../shared/styles/menu-panel.styles.js';
import rawStyles from './dropdown-item.css?inline';

const styles = unsafeCSS(rawStyles);

/**
 * A menu item for use inside `<l-dropdown>`.
 *
 * @slot - Label text.
 * @slot prefix - Leading content (e.g. icon). A `type="checkbox"` or `type="radio"` item ignores it unless `check-placement="end"` frees the leading column.
 * @slot suffix - Trailing content.
 * @slot submenu - Nested `l-dropdown-item` elements rendered in a submenu panel anchored to this item. Drop an `<hr>` between them for a separator.
 *
 * @csspart check - The check mark of a `type="checkbox"` or `type="radio"` item. It keeps its column when unchecked, hidden: `l-dropdown-item[checked]::part(check)` styles the checked one.
 * @csspart submenu - The floating submenu panel.
 *
 * @cssproperty --color - Text color.
 *
 * @attribute variant - destructive — Renders the item as a destructive action (red), for delete-style entries.
 * @attribute type - normal | checkbox | radio — `checkbox` is an independent on/off item (`menuitemcheckbox`); `radio` is one choice among the radio items of its group (`menuitemradio`), and checking it unchecks the others. A group is the radio items between the same separators or section labels.
 *
 * @customElement l-dropdown-item
 */
export class DropdownItem extends LuxenElement {
  static override styles = [hostStyles, menuPanelStyles, styles];

  private _submenuFloating = new PopoverController(this, {
    getTriggerElement: () => this,
    getFloatingElement: () => this._submenuEl,
    getArrowElement: () => null,
  });

  /** The value associated with this item. */
  @property()
  accessor value = '';

  /** Disables the item. */
  @property({ type: Boolean, reflect: true })
  accessor disabled = false;

  /**
   * The type of item: `normal`, `checkbox`, or `radio`. Radio items are
   * mutually exclusive within their group — the radio items of the same menu
   * level between the same separators (`<l-divider>`, `<hr>`) or section
   * labels (`<l-dropdown-label>`).
   */
  @property()
  accessor type: 'normal' | 'checkbox' | 'radio' = 'normal';

  /** Visual variant. `destructive` marks a delete-style action in red. */
  @property({ reflect: true })
  accessor variant: 'destructive' | undefined = undefined;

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

  /** Whether this item's submenu is open. Managed by the parent `l-dropdown`. */
  @property({ type: Boolean, reflect: true, attribute: 'submenu-open' })
  accessor submenuOpen = false;

  /**
   * Which side of a `type="checkbox"` or `type="radio"` item carries the check mark. `start` (the
   * default) puts it in the leading column, where it takes the place of any
   * `prefix`. `end` moves it to the trailing edge, freeing that column so the
   * item can show its own icon alongside the state.
   */
  @property({ reflect: true, attribute: 'check-placement' })
  accessor checkPlacement: 'start' | 'end' = 'start';

  @state()
  private accessor _hasSubmenu = false;

  /**
   * @internal The section label (`l-dropdown-label`) this item sits under, set
   * by the menu level that holds both. See `describeBySectionLabels`.
   */
  @state()
  accessor _sectionLabel: Element | null = null;

  /** @internal Whether the item carries a checked state: a `checkbox` or `radio` item. */
  get _checkable(): boolean {
    return this.type === 'checkbox' || this.type === 'radio';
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
  }

  private get _submenuEl(): HTMLElement | null {
    return this.shadowRoot!.querySelector<HTMLElement>('.submenu');
  }

  /** Returns the text label of this item (excludes nested submenu items). */
  getTextLabel(): string {
    const slot = this.shadowRoot?.querySelector<HTMLSlotElement>('slot:not([name])');
    if (!slot) return (this.textContent ?? '').trim();
    return slot
      .assignedNodes({ flatten: true })
      .map((node) => node.textContent ?? '')
      .join('')
      .trim();
  }

  /** Returns the enabled `l-dropdown-item` elements slotted into this item's submenu. */
  getSubmenuItems(): DropdownItem[] {
    const slot = this.shadowRoot?.querySelector<HTMLSlotElement>('slot[name="submenu"]');
    if (!slot) return [];
    return (slot.assignedElements() as DropdownItem[]).filter(
      (el) => el.tagName === tagName('dropdown-item').toUpperCase() && !el.disabled,
    );
  }

  /** Opens this item's submenu panel. No-op without submenu items. */
  openSubmenu() {
    if (!this._hasSubmenu || this.disabled || this.submenuOpen) return;
    this.submenuOpen = true;
  }

  /** Closes this item's submenu panel, including any open nested submenus. */
  closeSubmenu() {
    for (const child of this.getSubmenuItems()) child.closeSubmenu();
    if (this.submenuOpen) this.submenuOpen = false;
  }

  /**
   * The other radio items of this item's group: the `type="radio"` items of
   * the same menu level (same parent, same slot) up to the nearest separator
   * or section label on each side — the APG's separator-delimited group.
   */
  private _radioGroupPeers(): DropdownItem[] {
    const item = tagName('dropdown-item');
    const boundaries = new Set(['hr', tagName('divider'), tagName('dropdown-label')]);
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
    // A checked item turned into a radio later on. The first update is left
    // out: there, the checked setter has already settled the group.
    if (this.hasUpdated && changed.has('type') && this.type === 'radio' && this.checked) {
      this._uncheckRadioPeers();
    }
  }

  override updated(changed: PropertyValues<this>) {
    if (changed.has('submenuOpen')) {
      void this._handleSubmenuOpenChange();
    }
    if (changed.has('_sectionLabel')) {
      // The row is in this shadow root and the label in the light DOM above it:
      // no id can link them, but an element reference may point from a shadow
      // tree to a tree that contains it. Where the property is missing, the
      // item is simply left without a description.
      const row = this.shadowRoot!.querySelector<HTMLElement>('.item');
      if (row && 'ariaDescribedByElements' in row) {
        row.ariaDescribedByElements = this._sectionLabel ? [this._sectionLabel] : null;
      }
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
    };

    if (this.submenuOpen) {
      if (!this.isConnected) return;
      panel.showPopover();
      await this._submenuFloating.updatePosition(posOpts);
      if (!this.submenuOpen) return;
      await this._submenuFloating.animateShow(panel);
      this._submenuFloating.startPositioning(posOpts);
    } else {
      if (!panel.matches(':popover-open')) return;
      this._submenuFloating.stopPositioning();
      if (!(await this._submenuFloating.animateHide(panel))) return;
      if (panel.matches(':popover-open')) panel.hidePopover();
    }
  }

  private _renderCheck() {
    // The glyph is the --l-icon-check mask painted on the span itself
    // (dropdown-item.css): it keeps its 16px column whether checked or not.
    return html`<span
      class="check"
      part="check"
      aria-hidden="true"
    ></span>`;
  }

  private _onSubmenuSlotChange = (e: Event) => {
    const slot = e.target as HTMLSlotElement;
    const items = slot
      .assignedElements()
      .filter((el) => el.tagName === tagName('dropdown-item').toUpperCase()) as DropdownItem[];
    this._hasSubmenu = items.length > 0;
    settleRadioGroups(items);
    describeBySectionLabels(slot.assignedElements());
  };

  override render() {
    const isCheckbox = this.type === 'checkbox';
    const isRadio = this.type === 'radio';
    const checkable = this._checkable;
    const leadingCheck = checkable && this.checkPlacement === 'start';

    return html`
      <div
        class="item"
        role=${isCheckbox ? 'menuitemcheckbox' : isRadio ? 'menuitemradio' : 'menuitem'}
        aria-checked=${checkable ? String(this.checked) : nothing}
        aria-disabled=${this.disabled ? 'true' : nothing}
        aria-haspopup=${this._hasSubmenu ? 'menu' : nothing}
        aria-expanded=${this._hasSubmenu ? String(this.submenuOpen) : nothing}
        aria-controls=${this._hasSubmenu ? 'submenu' : nothing}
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
          id="label"
          ><slot></slot
        ></span>
        <slot name="suffix"></slot>
        ${checkable && this.checkPlacement === 'end' ? this._renderCheck() : nothing}
        ${
          this._hasSubmenu
            ? html`<span
                class="submenu-indicator"
                aria-hidden="true"
              ></span>`
            : nothing
        }
      </div>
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
 * Ties every item of one menu level to the section label above it, so the label
 * a sighted user reads over a group is announced with each of its items. A
 * label covers the items that follow it, up to the next separator or label.
 *
 * It is exposed as the item's description, not as a named `role="group"`: the
 * items of a level are flat siblings in one slot, and no element can wrap a
 * subset of them.
 */
export function describeBySectionLabels(elements: Element[]) {
  const item = tagName('dropdown-item');
  const label = tagName('dropdown-label');
  const separators = new Set(['hr', tagName('divider')]);
  let current: Element | null = null;
  for (const el of elements) {
    if (el.localName === label) current = el;
    else if (separators.has(el.localName)) current = null;
    else if (el.localName === item) (el as DropdownItem)._sectionLabel = current;
  }
}
