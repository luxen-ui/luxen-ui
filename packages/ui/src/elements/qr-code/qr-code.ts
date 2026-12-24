import { html, nothing, unsafeCSS } from 'lit';
import { property } from 'lit/decorators.js';
import { styleMap } from 'lit/directives/style-map.js';
import { encode } from 'uqr';
import { HasSlotController } from '../../shared/controllers/has-slot-controller.js';
import { LuxenElement } from '../../shared/luxen-element.js';
import hostStyles from '../../shared/styles/host.styles.js';
import { NO_LOGO, QUIET_ZONE, inFinder, logoZone, matrixToPath } from './qr-path.js';
import rawStyles from './qr-code.shadow.css?inline';

const styles = unsafeCSS(rawStyles);

/** Error correction levels of the QR code standard, lowest to highest. */
export type QrCodeErrorCorrection = 'L' | 'M' | 'Q' | 'H';

const LEVELS: ReadonlySet<string> = new Set(['L', 'M', 'Q', 'H']);

/** What `render()` needs, computed once per change of the encoded content. */
interface Drawing {
  /** Side of the SVG, in modules, quiet zone included. */
  size: number;
  /** Path data of the dark modules, finder patterns excepted. */
  path: string;
  /** Path data of the dark modules of the three finder patterns. */
  corners: string;
  /** Distance of the logo from each edge, as a fraction of the side; `null` without a logo. */
  logoInset: number | null;
}

/**
 * @summary Encodes a URL or short text into a QR code.
 *
 * Drawn as SVG, with an optional logo in its center.
 * @customElement l-qr-code
 *
 * @slot - A logo shown in the center of the code, such as an `<img>` or an `<l-icon>`. Decorative: it is hidden from assistive technologies. Slotting one raises the error correction to `H`.
 *
 * @cssproperty [--size=10rem] - Width of the code (any length). The code never grows wider than its container, and never shrinks below 0.396mm per module, the smallest a phone reads reliably.
 * @cssproperty [--color=var(--l-qr-code-color)] - Color of the modules. Keep it dark: a scanner needs dark modules on a light background.
 * @cssproperty [--corner-color=var(--color)] - Color of the three squares in the corners, the finder patterns a scanner locates the code with. Keep it as dark as `--color`.
 * @cssproperty [--background-color=var(--l-qr-code-background-color)] - Color behind the modules, quiet zone included. Keep it light and flat.
 *
 * @csspart qr-code - The `<svg>` holding the code.
 * @csspart logo - The centered box around the slotted logo.
 */
export class QrCode extends LuxenElement {
  static styles = [hostStyles, styles];

  /** Text to encode: a URL, a phone number, Wi-Fi credentials… Nothing is drawn while it is empty, or when it is too long: up to 2,331 bytes at the default error correction, 1,273 with a logo. */
  @property()
  value = '';

  /** Accessible name, read in place of the code: say it is a QR code and where it leads ("Acme website QR code"). Without it the code is hidden from assistive technologies. An `aria-label` or `aria-labelledby` on the element replaces it. */
  @property()
  label = '';

  /**
   * Lowest error correction level to use: `L` (7% of the code can be damaged), `M` (15%), `Q` (25%) or `H` (30%).
   * A higher level is picked when it fits in the same code size, and a slotted logo forces `H`.
   */
  @property({ attribute: 'error-correction' })
  errorCorrection: QrCodeErrorCorrection = 'M';

  /** Width of the logo, as a fraction of the code without its margin, from `0.1` to `0.25`. The modules behind it are cleared, with a light margin; on a small code the logo shrinks to keep the code readable. Only used with a slotted logo. */
  @property({ attribute: 'logo-size', type: Number })
  // A literal, not LOGO_SIZE_DEFAULT: the docs read the default from this line.
  logoSize = 0.2;

  private _slots = new HasSlotController(this, '[default]');
  private _drawing: Drawing | null = null;
  private _drawnKey = '';
  /** True while the host's `role="img"` is ours, so an authored role is never removed. */
  private _ownsRole = false;
  /** The `aria-label` we wrote on the host, to tell it from one the page wrote. */
  private _ownLabel: string | null = null;
  /** True during our own write, which `attributeChangedCallback` must not take for the page's. */
  private _writing = false;

  // The page's own name, which may change at any time.
  static override get observedAttributes(): string[] {
    return [...super.observedAttributes, 'aria-label', 'aria-labelledby'];
  }

  override attributeChangedCallback(attribute: string, old: string | null, value: string | null) {
    super.attributeChangedCallback(attribute, old, value);
    if (!attribute.startsWith('aria-') || value === old || this._writing) return;
    if (attribute === 'aria-label') {
      // A copy of a rendered code (`cloneNode()`, saved HTML) carries the label
      // we wrote on the original: it is ours, and follows `label`.
      const copied = value !== null && value === this.getAttribute('label')?.trim();
      this._ownLabel = copied ? value : null;
      if (copied && this.getAttribute('role') === 'img') this._ownsRole = true;
    }
    this.requestUpdate();
  }

  willUpdate() {
    const hasLogo = this._slots.test('[default]');
    // An attribute can hold any case: `error-correction="h"` is `H`. Removing it
    // writes `null`, and a framework binding can write `undefined`.
    const wanted = String(this.errorCorrection ?? '').toUpperCase() as QrCodeErrorCorrection;
    const level = hasLogo ? 'H' : LEVELS.has(wanted) ? wanted : 'M';
    // A binding can write a number or a `URL`. Half an emoji, left by a cut
    // string, can't be encoded: with the `u` flag, only a lone half matches.
    const text = String(this.value ?? '').replace(/\p{Surrogate}/gu, '\ufffd');
    // A slot change requests an update without changing a property, so the
    // drawing is keyed on everything it depends on rather than on `changed`.
    const key = JSON.stringify([text, level, hasLogo, this.logoSize]);
    if (key === this._drawnKey) return;
    this._drawnKey = key;
    this._drawing = this._draw(text, level, hasLogo);
  }

  private _draw(text: string, level: QrCodeErrorCorrection, hasLogo: boolean): Drawing | null {
    if (!text) return null;

    let modules: boolean[][];
    try {
      // `border: 0`: the quiet zone is added below, in the standard's 4 modules
      // rather than uqr's default of 1. `boostEcc` raises the level for free
      // whenever the code keeps the same size.
      modules = encode(text, { ecc: level, boostEcc: true, border: 0 }).data;
    } catch {
      const cause = hasLogo ? ', which its logo requires' : '';
      console.warn(
        `${this.localName}: the value is too long to fit in a QR code at error correction ${level}${cause}.`,
        this,
      );
      return null;
    }

    const count = modules.length;
    const size = count + QUIET_ZONE * 2;
    const layout = hasLogo ? logoZone(count, this.logoSize) : null;
    return {
      size,
      path: matrixToPath(modules, QUIET_ZONE, layout ?? NO_LOGO, (x, y) => !inFinder(count, x, y)),
      corners: matrixToPath(modules, QUIET_ZONE, NO_LOGO, (x, y) => inFinder(count, x, y)),
      // The logo is centered: its inset is half of what it leaves of the side.
      logoInset: layout ? (size - layout.logo) / 2 / size : null,
    };
  }

  /**
   * A named code is one image; an unnamed one is skipped (see render()), and so
   * is a code that is not drawn: there is nothing to see. The name comes from
   * `label`, or from an `aria-label` / `aria-labelledby` the page wrote. With
   * `role="none"` or `"presentation"` from the page the code stays decorative:
   * a label would give it a name back.
   */
  updated() {
    const current = this.getAttribute('aria-label');
    const authored =
      !!this.getAttribute('aria-labelledby') || (!!current && current !== this._ownLabel);
    const label = String(this.label ?? '').trim();
    const decorative = ['none', 'presentation'].includes(this.getAttribute('role') ?? '');
    const isImage = this._drawing !== null && !decorative && (label !== '' || authored);

    if (isImage && !this.hasAttribute('role')) {
      this.setAttribute('role', 'img');
      this._ownsRole = true;
    } else if (!isImage && this._ownsRole) {
      this.removeAttribute('role');
      this._ownsRole = false;
    }

    const own = isImage && !authored ? label : null;
    if (own === this._ownLabel) return;
    this._writing = true;
    if (own !== null) this.setAttribute('aria-label', own);
    else if (current === this._ownLabel) this.removeAttribute('aria-label');
    this._writing = false;
    this._ownLabel = own;
  }

  render() {
    const drawing = this._drawing;
    if (!drawing) return nothing;

    // The modules mean nothing read aloud: the host carries the name when
    // there is one, and everything inside stays out of the accessibility tree.
    return html`
      <svg
        part="qr-code"
        viewBox="0 0 ${drawing.size} ${drawing.size}"
        style=${styleMap({ '--_modules': String(drawing.size) })}
        shape-rendering="crispEdges"
        aria-hidden="true"
      >
        <rect
          class="background"
          width=${drawing.size}
          height=${drawing.size}
        />
        <path
          class="modules"
          d=${drawing.path}
        />
        <path
          class="corners"
          d=${drawing.corners}
        />
      </svg>
      <!-- Always rendered: without the slot, a logo added later would fire no
           slotchange and the code would never be redrawn around it. -->
      <div
        class="logo"
        part="logo"
        aria-hidden="true"
        ?hidden=${drawing.logoInset === null}
        style=${styleMap({ '--_logo-inset': String(drawing.logoInset ?? 0) })}
      >
        <slot></slot>
      </div>
    `;
  }
}
