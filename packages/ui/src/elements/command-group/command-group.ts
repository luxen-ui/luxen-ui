import { html, nothing, unsafeCSS, type PropertyValues } from 'lit';
import { property } from 'lit/decorators.js';
import { LuxenElement } from '../../shared/luxen-element.js';
import { toggleState } from '../../shared/custom-states.js';
import hostStyles from '../../shared/styles/host.styles.js';
import rawStyles from './command-group.shadow.css?inline';

const styles = unsafeCSS(rawStyles);

/**
 * A titled set of related `l-command-item` in an `<l-command>` menu ("Recent",
 * "Organizations", "Theme"). Hidden when none of its items matches the query.
 *
 * @summary A titled set of related commands in an `l-command` menu.
 *
 * @slot - The group's `l-command-item` elements.
 *
 * @csspart label - The group heading.
 *
 * @cssproperty [--label-color=var(--l-color-text-tertiary)] - Color of the group heading.
 *
 * @cssstate empty - None of the group's items is shown, so the group is hidden.
 *
 * @customElement l-command-group
 */
export class CommandGroup extends LuxenElement {
  static override styles = [hostStyles, styles];

  private readonly _internals = this.attachInternals();

  /** The group heading, also its accessible name. */
  @property()
  accessor label = '';

  /** The group's items stay visible whatever the query: results a server already matched. */
  @property({ type: Boolean, reflect: true, attribute: 'no-filter' })
  accessor noFilter = false;

  /** @internal Set by `l-command`: none of the group's items is shown. */
  setEmpty(empty: boolean) {
    toggleState(this._internals, 'empty', empty);
  }

  /** @internal Set by `l-command`: draw the divider above the group. */
  setDivided(divided: boolean) {
    toggleState(this._internals, 'divided', divided);
  }

  override connectedCallback() {
    super.connectedCallback();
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

  override render() {
    return html`
      <div class="group">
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
        <slot></slot>
      </div>
    `;
  }
}
