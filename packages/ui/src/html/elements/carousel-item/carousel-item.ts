import { html, unsafeCSS, type CSSResultGroup } from 'lit';
import { LuxenElement } from '../../shared/luxen-element.js';
import { toggleState } from '../../shared/custom-states.js';
import hostStyles from '../../shared/styles/host.styles.js';
import rawStyles from './carousel-item.css?inline';

const styles = unsafeCSS(rawStyles);

/** The custom states `<l-carousel>` sets on its slides. */
export type CarouselItemState = 'selected' | 'fully-visible';

/**
 * @summary A single slide inside `<l-carousel>`.
 *
 * @cssproperty --aspect-ratio - Aspect ratio of the slide.
 *
 * @cssstate selected - The slide belongs to the selected position: the one the dots mark and the arrows move from. One slide in most carousels; several when `slides-to-scroll` groups them, or at the end, where `contain-scroll="trimSnaps"` merges the last positions. Set as soon as a slide is chosen, before the move ends. None while the carousel is inactive.
 * @cssstate fully-visible - The whole slide shows in the carousel viewport, within a pixel. A slide cut by an edge, or out of view, does not have it: style `:not(:state(fully-visible))` to dim the slides that peek in. Follows the slides as they move.
 *
 * @customElement l-carousel-item
 */
export class CarouselItem extends LuxenElement {
  static override styles: CSSResultGroup = [hostStyles, styles];

  private _internals = this.attachInternals();

  override connectedCallback() {
    super.connectedCallback();
    this.setAttribute('role', 'group');
  }

  /** @internal Set by `<l-carousel>`. */
  _setCarouselState(name: CarouselItemState, on: boolean) {
    toggleState(this._internals, name, on);
  }

  override render() {
    return html` <slot></slot> `;
  }
}
