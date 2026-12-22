import { html, nothing, unsafeCSS } from 'lit';
import { keyed } from 'lit/directives/keyed.js';
import { LuxenElement } from '../../shared/luxen-element.js';
import { HasSlotController } from '../../shared/controllers/has-slot-controller.js';
import { html as staticHtml, literal } from 'lit/static-html.js';
import { property, state } from 'lit/decorators.js';
import hostStyles from '../../shared/styles/host.styles.js';
import rawStyles from './avatar.css?inline';

const styles = unsafeCSS(rawStyles);

/** Splits a text into the characters a reader sees, whatever the language. */
const graphemes = new Intl.Segmenter(undefined, { granularity: 'grapheme' });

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
 * @example getInitials('हिमांशु शर्मा')           // 'हिश' (a letter keeps its vowel sign)
 * @example getInitials('')                    // ''
 */
function getInitials(name: string = ''): string {
  const words = name.normalize('NFC').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '';

  // By grapheme, not by code point: a flag, a joined emoji or a letter with its
  // vowel sign is several code points, and half of it is another character.
  const firstLetter = (word: string) => [...graphemes.segment(word)][0].segment;

  const first = firstLetter(words[0]);
  const last = words.length > 1 ? firstLetter(words[words.length - 1]) : '';
  return (first + last).toUpperCase();
}

/**
 * @summary Represents a person or an entity with an image, initials or an icon.
 * @customElement l-avatar
 *
 * @slot - Text or an icon to show in place of the default icon, such as a count ("+5"). Shown only without `name` and `src`.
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

  // `aria-label` is the page's own name, and may change at any time. The other
  // two are written on the host by `l-dropdown` when the avatar is its trigger.
  static override get observedAttributes(): string[] {
    return [...super.observedAttributes, 'aria-label', 'aria-haspopup', 'aria-expanded'];
  }

  private _slots = new HasSlotController(this, '[default]');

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
  /** The `aria-label` we wrote on the host, to tell it from one the page wrote. */
  private _ownLabel: string | null = null;
  /** True during our own write, which `attributeChangedCallback` must not take for the page's. */
  private _writing = false;

  override attributeChangedCallback(attribute: string, old: string | null, value: string | null) {
    super.attributeChangedCallback(attribute, old, value);
    if (!attribute.startsWith('aria-') || value === old || this._writing) return;
    if (attribute === 'aria-label') {
      // A copy of a rendered avatar (`cloneNode()`, saved HTML) carries the
      // label we wrote on the original: it is ours, and follows `name`.
      const copied = value !== null && value === this.getAttribute('name')?.trim();
      this._ownLabel = copied ? value : null;
      if (copied && this.getAttribute('role') === 'img') this._ownsRole = true;
    }
    this.requestUpdate();
  }

  updated() {
    this._syncHostSemantics();
  }

  /** `name` without its outer spaces. A framework binding can write `undefined` or `null`. */
  private get _trimmedName(): string {
    return typeof this.name === 'string' ? this.name.trim() : '';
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
   * - `role="none"` or `"presentation"` from the page: no label, which would
   *   give a name back to an avatar meant to be decorative.
   */
  private _syncHostSemantics() {
    const label = this.getAttribute('aria-label');
    const authoredLabel =
      this.hasAttribute('aria-labelledby') || (label !== null && label !== this._ownLabel);
    const name = this._trimmedName;
    const decorative = ['none', 'presentation'].includes(this.getAttribute('role') ?? '');
    const isImage = !this.interactive && !decorative && (name !== '' || authoredLabel);

    if (isImage && !this.hasAttribute('role')) {
      this.setAttribute('role', 'img');
      this._ownsRole = true;
    } else if (!isImage && this._ownsRole) {
      this.removeAttribute('role');
      this._ownsRole = false;
    }

    const own = isImage && !authoredLabel ? name : null;
    if (own === this._ownLabel) return;
    this._writing = true;
    if (own !== null) this.setAttribute('aria-label', own);
    else if (label === this._ownLabel) this.removeAttribute('aria-label');
    this._writing = false;
    this._ownLabel = own;
  }

  private get _tag() {
    return this.interactive ? literal`button` : literal`div`;
  }

  render() {
    const name = this._trimmedName;
    // Keyed: a new `src` gets a new `<img>`. The same one would keep showing
    // the previous person's picture until the next has loaded.
    const content =
      this.src && !this._hasError
        ? keyed(
            this.src,
            html`<img
              src=${this.src}
              alt=${name}
              @error=${this._onError}
            />`,
          )
        : name
          ? html`<span class="initials">${getInitials(name)}</span>`
          : html`<slot></slot>${
                this._slots.test('[default]')
                  ? nothing
                  : html`<span
                      class="icon"
                      aria-hidden="true"
                    ></span>`
              }`;

    return staticHtml`
      <${this._tag}
        class="base"
        part="avatar"
        type=${this.interactive ? 'button' : nothing}
        aria-label=${(this.interactive && name) || nothing}
        aria-haspopup=${(this.interactive && this.getAttribute('aria-haspopup')) || nothing}
        aria-expanded=${(this.interactive && this.getAttribute('aria-expanded')) || nothing}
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
