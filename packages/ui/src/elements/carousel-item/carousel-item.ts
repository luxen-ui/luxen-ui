import { html, unsafeCSS, type CSSResultGroup } from 'lit';
import { state } from 'lit/decorators.js';
import { syncDefaultAttribute } from '../../shared/default-attribute.js';
import { LocalizeController } from '../../shared/localize.js';
import { LuxenElement } from '../../shared/luxen-element.js';
import { toggleState } from '../../shared/custom-states.js';
import hostStyles from '../../shared/styles/host.styles.js';
import rawStyles from './carousel-item.shadow.css?inline';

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

  private _localize = new LocalizeController(this);

  /** The place of the slide, from 1, and how many there are. */
  @state() private accessor _position: { position: number; total: number } | null = null;

  /** The name and the role description the slide gave itself, to leave the page's own. */
  private _name: string | null = null;
  private _roleDescription: string | null = null;

  override connectedCallback() {
    super.connectedCallback();
    if (!this.hasAttribute('role')) this.setAttribute('role', 'group');
  }

  /** @internal Set by `<l-carousel>`. */
  _setCarouselState(name: CarouselItemState, on: boolean) {
    toggleState(this._internals, name, on);
  }

  /** @internal Set by `<l-carousel>`; a total of 0 for a slide taken out. */
  _setCarouselPosition(position: number, total: number) {
    if (this._position?.position === position && this._position.total === total) return;
    this._position = total ? { position, total } : null;
  }

  /** A role of the page's own (`tabpanel`, `listitem`) says enough by itself. */
  override updated() {
    const slide = this.getAttribute('role') === 'group' && this._position;
    this._roleDescription = syncDefaultAttribute(
      this,
      'aria-roledescription',
      this._roleDescription,
      slide ? this._localize.term('slide') : null,
    );
    this._name = syncDefaultAttribute(
      this,
      'aria-label',
      this._name,
      slide && !this.hasAttribute('aria-labelledby')
        ? this._localize.term('slidePosition', slide.position, slide.total)
        : null,
    );
  }

  override render() {
    return html` <slot></slot> `;
  }
}
