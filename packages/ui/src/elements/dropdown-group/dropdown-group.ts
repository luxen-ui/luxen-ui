import { html, nothing, unsafeCSS, type CSSResultGroup, type PropertyValues } from 'lit';
import { property } from 'lit/decorators.js';
import { LuxenElement } from '../../shared/luxen-element.js';
import hostStyles from '../../shared/styles/host.styles.js';
import rawStyles from './dropdown-group.shadow.css?inline';
import { DropdownGroupItemsChangeEvent } from './events.js';

export { DropdownGroupItemsChangeEvent } from './events.js';

const styles = unsafeCSS(rawStyles);

/**
 * A titled group of `l-dropdown-item` inside an `<l-dropdown>` or a submenu
 * ("Layout", "Sort by"). Screen readers announce its title when focus enters
 * the group, and its `type="radio"` items form one radio group.
 *
 * @summary A titled group of items inside `l-dropdown`.
 *
 * @slot - The group's `l-dropdown-item` elements.
 *
 * @csspart label - The group heading.
 *
 * @cssproperty [--label-color=var(--l-color-text-tertiary)] - Color of the group heading.
 *
 * @customElement l-dropdown-group
 */
export class DropdownGroup extends LuxenElement {
  static override styles: CSSResultGroup = [hostStyles, styles];

  /** The group heading, also its accessible name. */
  @property()
  accessor label = '';

  override connectedCallback() {
    super.connectedCallback();
    // The role goes on the host, the node that sits in the `role="menu"`
    // light-DOM subtree, between the menu and its menuitems. A role set by the
    // app is kept.
    if (!this.hasAttribute('role')) this.setAttribute('role', 'group');
  }

  override updated(changed: PropertyValues<this>) {
    // Named from `label`, unless the app named the group itself. The heading in
    // the shadow root is hidden from assistive tech, so it is not read twice.
    if (changed.has('label') && !this.hasAttribute('aria-labelledby')) {
      const old = changed.get('label');
      const own = this.getAttribute('aria-label');
      if (own === null || own === old) {
        if (this.label) this.setAttribute('aria-label', this.label);
        else this.removeAttribute('aria-label');
      }
    }
  }

  // Items added to or removed from the group never reach the `slotchange` of
  // the level that holds it: tell that level, so it recounts its items.
  private _onSlotChange = () => {
    this.dispatchEvent(new DropdownGroupItemsChangeEvent());
  };

  override render() {
    return html`
      ${
        this.label
          ? html`<div
              class="label"
              part="label"
              aria-hidden="true"
            >
              ${this.label}
            </div>`
          : nothing
      }
      <slot @slotchange=${this._onSlotChange}></slot>
    `;
  }
}
