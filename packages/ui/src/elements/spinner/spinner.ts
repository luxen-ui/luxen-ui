import { html, unsafeCSS } from 'lit';
import { property } from 'lit/decorators.js';
import { LuxenElement } from '../../shared/luxen-element.js';
import { getTranslation, LocalizeController } from '../../shared/localize.js';
import hostStyles from '../../shared/styles/host.styles.js';
import rawStyles from './spinner.shadow.css?inline';

const styles = unsafeCSS(rawStyles);

/** Every name a spinner of this page wrote, and the default one, to recognize them on a copy. */
const writtenNames = new Set([getTranslation('en').loading]);

/**
 * @summary Shows that something is loading, for an unknown time.
 * @customElement l-spinner
 *
 * @csspart spinner - The spinner itself, an `<svg>`: the ring and the turning arc.
 *
 * @cssproperty [--size=1em] - Width and height. Follows the text size by default.
 * @cssproperty [--indicator-color=currentColor] - Color of the turning arc. The ring behind it is the same color, lighter.
 * @cssproperty [--duration=0.75s] - Time of one full turn. No effect under `prefers-reduced-motion: reduce`, where the arc fades in place.
 */
export class Spinner extends LuxenElement {
  static override styles = [hostStyles, styles];

  // The page may write its own `aria-label` or `role`, and change them at any time.
  static override get observedAttributes(): string[] {
    return [...super.observedAttributes, 'aria-label', 'role'];
  }

  /**
   * Accessible name of the spinner, read by screen readers. Name what is
   * loading ("Loading results") when the page has several spinners. Defaults
   * to the localized "Loading". An `aria-label` on the element wins over it.
   */
  @property()
  accessor label = '';

  private _localize = new LocalizeController(this);

  /** The `aria-label` we wrote on the host, to tell it from one the page wrote. */
  private _ownLabel: string | null = null;
  /** True during our own writes, which `attributeChangedCallback` must not take for the page's. */
  private _writing = false;

  override attributeChangedCallback(attribute: string, old: string | null, value: string | null) {
    super.attributeChangedCallback(attribute, old, value);
    if (!['aria-label', 'role'].includes(attribute) || value === old || this._writing) return;
    // A copy of a rendered spinner (`cloneNode()`, saved HTML) carries the role
    // and the label we wrote on the original: they are ours, and follow `label`.
    if (attribute === 'aria-label' && value !== null && !this.hasUpdated) {
      const copied =
        this.getAttribute('role') === 'progressbar' &&
        (writtenNames.has(value) ||
          value === this.getAttribute('label') ||
          value === this._localize.term('loading'));
      if (copied) this._ownLabel = value;
    }
    this.requestUpdate();
  }

  protected override updated() {
    this._syncHostSemantics();
  }

  /**
   * The role and the name go on the host, not on the `<svg>`: Chrome adds a
   * label found in a shadow root to the name of the button around it, even
   * when the host is `aria-hidden` ("Loading Saving…").
   */
  private _syncHostSemantics() {
    const current = this.getAttribute('aria-label');
    const authored = Boolean(current?.trim()) && current !== this._ownLabel;
    // A name would bring back a spinner the page made decorative.
    const decorative = ['none', 'presentation'].includes(this.getAttribute('role') ?? '');
    const own = authored || decorative ? null : this.label || this._localize.term('loading');

    this._writing = true;
    if (!this.hasAttribute('role')) this.setAttribute('role', 'progressbar');
    if (own !== null) this.setAttribute('aria-label', own);
    else if (!authored) this.removeAttribute('aria-label');
    this._writing = false;
    this._ownLabel = own;
    if (own !== null) writtenNames.add(own);
  }

  override render() {
    return html`
      <svg
        part="spinner"
        aria-hidden="true"
        viewBox="0 0 24 24"
      >
        <path
          d="M12,1A11,11,0,1,0,23,12,11,11,0,0,0,12,1Zm0,19a8,8,0,1,1,8-8A8,8,0,0,1,12,20Z"
          opacity=".25"
        />
        <path
          d="M10.14,1.16a11,11,0,0,0-9,8.92A1.59,1.59,0,0,0,2.46,12,1.52,1.52,0,0,0,4.11,10.7a8,8,0,0,1,6.66-6.61A1.42,1.42,0,0,0,12,2.69h0A1.57,1.57,0,0,0,10.14,1.16Z"
          class="spinner"
        />
      </svg>
    `;
  }
}
