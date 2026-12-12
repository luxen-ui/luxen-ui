import { property } from 'lit/decorators.js';
import { LuxenElement } from '../../shared/luxen-element.js';

export type DividerOrientation = 'horizontal' | 'vertical';

/**
 * @summary Dividers visually separate or group elements.
 *
 * @example <l-divider></l-divider>
 *
 * @cssproperty --color - The color of the divider line.
 * @cssproperty --thickness - The thickness of the divider line.
 * @cssproperty --spacing - The spacing between the divider and its neighboring elements.
 *
 * @customElement l-divider
 */
export class Divider extends LuxenElement {
  override createRenderRoot() {
    return this;
  }

  /** The divider's orientation. */
  @property({ reflect: true })
  orientation: DividerOrientation = 'horizontal';

  /** Optional text label displayed over the divider line. Also names the separator for assistive technology. */
  @property({ reflect: true })
  label?: string;

  override connectedCallback() {
    super.connectedCallback();
    this.setAttribute('role', 'separator');
  }

  override updated(changed: Map<string, unknown>) {
    if (changed.has('orientation')) {
      if (this.orientation === 'vertical') {
        this.setAttribute('aria-orientation', 'vertical');
      } else {
        this.removeAttribute('aria-orientation');
      }
    }
    // The label is drawn by CSS (`::after`), which a separator does not expose:
    // its children are presentational. Name the separator with it instead.
    // An `aria-label` the page wrote wins, and is never removed.
    if (changed.has('label')) {
      const authored = !this._ownsLabel && this.hasAttribute('aria-label');
      if (this.label && !authored) {
        this.setAttribute('aria-label', this.label);
        this._ownsLabel = true;
      } else if (!this.label && this._ownsLabel) {
        this.removeAttribute('aria-label');
        this._ownsLabel = false;
      }
    }
  }

  /** True while the host's `aria-label` is the one copied from `label`. */
  private _ownsLabel = false;
}
