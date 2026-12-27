import type { PropertyValues } from 'lit';
import { css, html, svg, unsafeCSS } from 'lit';
import { property } from 'lit/decorators.js';
import type { ColorScheme } from '../../color-scheme.js';
import { LuxenElement } from '../../shared/luxen-element.js';
import hostStyles from '../../shared/styles/host.styles.js';
import rawStyles from './color-scheme-icon.shadow.css?inline';

const styles = unsafeCSS(rawStyles);

/**
 * Follows the OS, the page and any section around the icon, with no script.
 * Kept out of the `.css` file: for older targets, Vite's CSS minifier rewrites
 * `light-dark()` into variables set by the page's own stylesheet, which a
 * shadow root cannot count on, and the icon would never leave the sun.
 */
const followStyles = css`
  :host {
    --_color-scheme-icon: light-dark(white, black);
  }
`;

export type { ColorScheme };

/**
 * Tells the stylesheet which scheme applies where the icon sits. Registered as
 * a `<color>`, `light-dark(white, black)` computes to one of the two, which a
 * style query can compare; unregistered, it would stay the text of the
 * function. `@property` is not honoured in a shadow root, hence the script.
 */
const SCHEME_PROPERTY = '--_color-scheme-icon';

if (typeof CSS !== 'undefined' && 'registerProperty' in CSS) {
  try {
    CSS.registerProperty({
      name: SCHEME_PROPERTY,
      syntax: '<color>',
      inherits: true,
      initialValue: 'white',
    });
  } catch {
    // Already registered by another copy of this module.
  }
}

/** Eight ray dots on a circle of radius 9.2 around the glyph's centre. */
const RAYS = Array.from({ length: 8 }, (_, i) => {
  const angle = (i * Math.PI) / 4;
  return {
    i,
    cx: (12 + Math.cos(angle) * 9.2).toFixed(2),
    cy: (12 + Math.sin(angle) * 9.2).toFixed(2),
  };
});

/**
 * @summary Shows whether the page is in light or dark mode.
 *
 * A sun that turns into a moon. It only shows the mode: the button or the menu
 * row around it changes it.
 *
 * Without `scheme`, it follows the `color-scheme` that applies where it sits:
 * the page's, or the one of a section that sets its own.
 *
 * @example In a menu row, where the row is the control
 * ```html
 * <l-dropdown-item type="checkbox" checked>
 *   <l-color-scheme-icon slot="prefix" scheme="dark"></l-color-scheme-icon>
 *   Dark theme
 * </l-dropdown-item>
 * ```
 *
 * @cssproperty [--size=1em] - Width and height of the glyph.
 * @cssproperty [--color=currentColor] - Glyph color.
 *
 * @csspart color-scheme-icon - The root `<svg>`. Its `rotate` and `transition` set the tilt of the glyph, not the timing of the sun, its rays or the moon.
 *
 * @customElement l-color-scheme-icon
 */
export class ColorSchemeIcon extends LuxenElement {
  static override styles = [hostStyles, followStyles, styles];

  /**
   * Which glyph to show, whatever the page: `light` for the sun, `dark` for the
   * moon. Without it, or with any other value, the icon follows the
   * `color-scheme` that applies where it sits.
   */
  @property({ reflect: true })
  scheme?: ColorScheme;

  /**
   * Accessible name of the icon, which becomes an image (`role="img"`). Without
   * it, the icon is hidden from screen readers: leave it out in a button or a
   * menu row that has a name.
   */
  @property()
  label?: string;

  override willUpdate(changed: PropertyValues<this>) {
    if (this.hasUpdated && !changed.has('label')) return;

    if (this.label) {
      this.setAttribute('role', 'img');
      this.setAttribute('aria-label', this.label);
      this.removeAttribute('aria-hidden');
      return;
    }

    // Only what a previous `label` wrote, never the page's own attributes.
    if (changed.get('label')) {
      this.removeAttribute('role');
      this.removeAttribute('aria-label');
    }

    const named = ['aria-label', 'aria-labelledby'].some((name) => this.getAttribute(name)?.trim());
    if (named) {
      // Named by the page: a name needs a role to be announced.
      if (!this.hasAttribute('role')) this.setAttribute('role', 'img');
    } else {
      this.setAttribute('aria-hidden', 'true');
    }
  }

  override render() {
    return html`
      <svg
        part="color-scheme-icon"
        viewBox="0 0 24 24"
        aria-hidden="true"
      >
        <mask id="crescent">
          <rect
            width="24"
            height="24"
            fill="#fff"
          />
          <circle
            class="biter"
            cx="12"
            cy="12"
            r="9"
            fill="#000"
          />
        </mask>

        <circle
          class="disc"
          cx="12"
          cy="12"
          r="9"
          mask="url(#crescent)"
        />

        <!-- \`svg\`, not \`html\`: a nested template is parsed as HTML even when it
             sits inside an <svg>, so these circles would land in the HTML
             namespace and render nothing at all. -->
        ${RAYS.map(
          (ray) => svg`
            <circle
              class="ray"
              cx=${ray.cx}
              cy=${ray.cy}
              r="1.5"
              style="--_index:${ray.i}"
            />
          `,
        )}
      </svg>
    `;
  }
}
