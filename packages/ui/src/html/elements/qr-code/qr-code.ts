import { html, nothing, unsafeCSS } from 'lit';
import { property } from 'lit/decorators.js';
import { styleMap } from 'lit/directives/style-map.js';
import { encode } from 'uqr';
import { HasSlotController } from '../../shared/controllers/has-slot-controller.js';
import { LuxenElement } from '../../shared/luxen-element.js';
import hostStyles from '../../shared/styles/host.styles.js';
import { NO_LOGO, QUIET_ZONE, inFinder, logoZone, matrixToPath } from './qr-path.js';
import rawStyles from './qr-code.css?inline';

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

  /** Text to encode: a URL, a phone number, Wi-Fi credentials… Nothing is drawn while it is empty. */
  @property()
  value = '';

  /** Accessible name, read in place of the code: say it is a QR code and where it leads ("Acme website QR code"). Without it the code is hidden from assistive technologies. */
  @property()
  label = '';

  /**
   * Lowest error correction level to use: `L` (7% of the code can be damaged), `M` (15%), `Q` (25%) or `H` (30%).
   * A higher level is picked when it fits in the same code size, and a slotted logo forces `H`.
   */
  @property({ attribute: 'error-correction' })
  errorCorrection: QrCodeErrorCorrection = 'M';

  /** Width of the logo, as a fraction of the code, from `0.1` to `0.25`. The modules behind it are cleared, with a light margin; on a small code the logo shrinks rather than clear more than 35% of its width. Only used with a slotted logo. */
  @property({ attribute: 'logo-size', type: Number })
  // A literal, not LOGO_SIZE_DEFAULT: the docs read the default from this line.
  logoSize = 0.2;

  private _slots = new HasSlotController(this, '[default]');
  private _drawing: Drawing | null = null;
  private _drawnKey = '';
  /** True while the host's `role="img"` is ours, so an authored role is never removed. */
  private _ownsRole = false;
  /** True while the host's `aria-label` is ours, so an authored one is never removed. */
  private _ownsLabel = false;

  willUpdate() {
    const hasLogo = this._slots.test('[default]');
    // An attribute can hold any case: `error-correction="h"` is `H`.
    const wanted = this.errorCorrection.toUpperCase() as QrCodeErrorCorrection;
    const level = hasLogo ? 'H' : LEVELS.has(wanted) ? wanted : 'M';
    // A slot change requests an update without changing a property, so the
    // drawing is keyed on everything it depends on rather than on `changed`.
    const key = JSON.stringify([this.value, level, hasLogo, this.logoSize]);
    if (key === this._drawnKey) return;
    this._drawnKey = key;
    this._drawing = this._draw(level, hasLogo);
  }

  private _draw(level: QrCodeErrorCorrection, hasLogo: boolean): Drawing | null {
    if (!this.value) return null;

    let modules: boolean[][];
    try {
      // `border: 0`: the quiet zone is added below, in the standard's 4 modules
      // rather than uqr's default of 1. `boostEcc` raises the level for free
      // whenever the code keeps the same size.
      modules = encode(this.value, { ecc: level, boostEcc: true, border: 0 }).data;
    } catch {
      console.warn(`${this.localName}: the value is too long to fit in a QR code.`, this);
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

  updated() {
    // The stylesheet turns the module count into a minimum width (qr-code.css).
    if (this._drawing) this.style.setProperty('--_modules', String(this._drawing.size));
    else this.style.removeProperty('--_modules');

    // A named code is one image; an unnamed one is skipped (see render()), and
    // so is a code that is not drawn: there is nothing to see.
    if (this.label && this._drawing) {
      if (!this.hasAttribute('role')) {
        this.setAttribute('role', 'img');
        this._ownsRole = true;
      }
      if (this._ownsLabel || !this.hasAttribute('aria-label')) {
        this.setAttribute('aria-label', this.label);
        this._ownsLabel = true;
      }
      return;
    }
    if (this._ownsRole) this.removeAttribute('role');
    if (this._ownsLabel) this.removeAttribute('aria-label');
    this._ownsRole = false;
    this._ownsLabel = false;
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
