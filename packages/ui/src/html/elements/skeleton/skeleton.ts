import { LuxenElement } from '../../shared/luxen-element.js';

/**
 * @summary Shows where content will appear while it loads.
 * @customElement l-skeleton
 *
 * @attribute shape - circle | text — Placeholder shape. Without it, a block.
 * @attribute animation - pulse | wave — Loading animation. Default `pulse`.
 *
 * @cssproperty --width - Width of the skeleton
 * @cssproperty --height - Height of the skeleton
 */
export class Skeleton extends LuxenElement {
  override createRenderRoot() {
    return this;
  }
}
