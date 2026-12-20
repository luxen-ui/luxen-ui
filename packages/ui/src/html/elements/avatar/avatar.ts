import { html, nothing, svg, unsafeCSS } from 'lit';
import { LuxenElement } from '../../shared/luxen-element.js';
import { html as staticHtml, literal } from 'lit/static-html.js';
import { property, state } from 'lit/decorators.js';
import hostStyles from '../../shared/styles/host.styles.js';
import rawStyles from './avatar.css?inline';

const styles = unsafeCSS(rawStyles);

/**
 * Extracts up to two uppercase initials from a name: the first letter of the
 * first word, plus the first letter of the last word when there is more than one.
 *
 * Splits on whitespace rather than relying on a `\b`/`\w` regex, which only
 * recognises ASCII and mangles accented or non-ASCII names.
 *
 * @param name - The name to extract initials from. Defaults to an empty string.
 * @return The uppercased initials, or an empty string when `name` is blank.
 *
 * @example getInitials('John Doe')            // 'JD'
 * @example getInitials('Markus Nösterer')     // 'MN'  (accents preserved)
 * @example getInitials('Cher')                // 'C'   (single word → one initial)
 * @example getInitials('  John   Doe  ')      // 'JD'  (extra whitespace ignored)
 * @example getInitials('')                    // ''
 */
function getInitials(name: string = ''): string {
  const words = name.normalize('NFC').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '';

  // Spreading iterates by code point, so an accented letter (or an astral
  // character like an emoji) is taken whole instead of a broken half.
  // oxlint-disable-next-line typescript/no-misused-spread -- code-point-safe first char is the intent
  const firstLetter = (word: string) => [...word][0];

  const first = firstLetter(words[0]);
  const last = words.length > 1 ? firstLetter(words[words.length - 1]) : '';
  return (first + last).toUpperCase();
}

const defaultIcon = svg`<svg class="icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
  <path d="M12,4A4,4 0 0,1 16,8A4,4 0 0,1 12,12A4,4 0 0,1 8,8A4,4 0 0,1 12,4M12,14C16.42,14 20,15.79 20,18V20H4V18C4,15.79 7.58,14 12,14Z" />
</svg>`;

/**
 * @summary An avatar component for displaying user images, initials, or a default icon.
 * @customElement l-avatar
 *
 * @cssproperty [--size=2.5rem] - Box size (any length; rem follows the text size the user sets). Set it inline (e.g. `style="--size: 1.25rem"`) for an arbitrary size beyond the `size` token scale; the font then follows proportionally. The `size` attribute sets it to the matching token.
 * @cssproperty --color - Background fill color for initials and the default icon.
 * @cssproperty --text-color - Initials/icon color over `--color`. Defaults to an auto-derived readable color; set it to enforce a specific brand color (overrides the automatic choice).
 * @cssproperty --appearance - Set to `circle` for a fully circular avatar (default is a rounded square).
 *
 * @csspart avatar - The avatar container that paints `--color`; style it (e.g. `color`) to override the auto-derived text color.
 *
 * @cssClass .l-avatar-group - Flex wrapper that overlaps a row of stacked avatars.
 */
export class Avatar extends LuxenElement {
  static styles = [hostStyles, styles];

  /** Image URL. Falls back to initials (then the default icon) if it fails to load. */
  @property()
  src = '';

  /** Name used as the accessible label and to derive the initials fallback. */
  @property()
  name = '';

  /** Avatar size: `xs`, `sm`, `md` (default), `lg`, or `xl`. */
  @property({ reflect: true })
  size = 'md';

  /** Count shown in the corner badge. `0` hides the badge. */
  @property({ type: Number })
  badge = 0;

  /** Render as a `<button>` with focus ring and hover states. */
  @property({ type: Boolean, reflect: true })
  interactive = false;

  @state() private _hasError = false;

  willUpdate(changed: Map<string, unknown>) {
    if (changed.has('src')) {
      this._hasError = false;
    }
  }

  /** True while the host's `role="img"` is ours, so an authored role is never removed. */
  private _ownsRole = false;
  /** True while the host's `aria-label` is ours, so an authored one is never replaced. */
  private _ownsLabel = false;

  updated() {
    this._syncHostSemantics();

    const isCircle = getComputedStyle(this).getPropertyValue('--appearance').trim() === 'circle';
    this.style.borderRadius = isCircle ? '50%' : '';
  }

  /**
   * The host is an image only while it has a name to give: from `name`, or from
   * an `aria-label` / `aria-labelledby` the page wrote.
   *
   * - No name: no role. An unnamed `role="img"` is announced as "image" with
   *   nothing after it, and it would hide slotted text ("+5") from assistive
   *   technologies, since the children of an image are not exposed.
   * - `interactive`: no role either. The avatar renders a focusable `<button>`,
   *   and an image cannot hold one; the button carries the name (see render()).
   */
  private _syncHostSemantics() {
    const authoredLabel =
      this.hasAttribute('aria-labelledby') || (!this._ownsLabel && this.hasAttribute('aria-label'));
    // A framework binding can write `undefined` or `null`: only real text names it.
    const name = typeof this.name === 'string' ? this.name.trim() : '';
    const isImage = !this.interactive && (name !== '' || authoredLabel);

    if (isImage && !this.hasAttribute('role')) {
      this.setAttribute('role', 'img');
      this._ownsRole = true;
    } else if (!isImage && this._ownsRole) {
      this.removeAttribute('role');
      this._ownsRole = false;
    }

    if (isImage && !authoredLabel && name) {
      this.setAttribute('aria-label', name);
      this._ownsLabel = true;
    } else if (this._ownsLabel) {
      this.removeAttribute('aria-label');
      this._ownsLabel = false;
    }
  }

  private get _tag() {
    return this.interactive ? literal`button` : literal`div`;
  }

  render() {
    const content =
      this.src && !this._hasError
        ? html`<img
            src=${this.src}
            alt=${this.name || ''}
            @error=${this._onError}
          />`
        : this.name
          ? html`<span class="initials">${getInitials(this.name)}</span>`
          : html`<slot>${defaultIcon}</slot>`;

    return staticHtml`
      <${this._tag}
        class="base"
        part="avatar"
        type=${this.interactive ? 'button' : nothing}
        aria-label=${this.interactive && this.name ? this.name : nothing}
      >
        ${content}
      </${this._tag}>
      ${
        this.badge
          ? html`<div
              class="badge"
              aria-hidden="true"
            >
              ${this.badge}
            </div>`
          : nothing
      }
    `;
  }

  private _onError = () => {
    this._hasError = true;
  };
}
