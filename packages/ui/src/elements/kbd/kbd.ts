import { html, unsafeCSS } from 'lit';
import { property } from 'lit/decorators.js';
import { LuxenElement } from '../../shared/luxen-element.js';
import { LocalizeController, type TermKey } from '../../shared/localize.js';
import {
  SHORTCUT_GLYPHS,
  displayShortcut,
  isApplePlatform,
  parseShortcut,
  spokenShortcut,
} from '../../shared/shortcut.js';
import { cls } from '../../registry.js';
import hostStyles from '../../shared/styles/host.styles.js';
import visuallyHiddenStyles from '../../shared/styles/visually-hidden.styles.js';
import rawStyles from './kbd.shadow.css?inline';

const styles = unsafeCSS(rawStyles);

export type KbdPlatform = 'apple' | 'other';

/** Spoken names of the keys that have one, by `KeyboardEvent.key`. */
const SPOKEN: Record<string, TermKey | [apple: TermKey, other: TermKey]> = {
  Meta: ['keyCommand', 'keyWindows'],
  Control: 'keyControl',
  Alt: ['keyOption', 'keyAlt'],
  Shift: 'keyShift',
  ArrowUp: 'keyArrowUp',
  ArrowDown: 'keyArrowDown',
  ArrowLeft: 'keyArrowLeft',
  ArrowRight: 'keyArrowRight',
  Escape: 'keyEscape',
  Enter: 'keyEnter',
  Backspace: 'keyBackspace',
  Delete: 'keyDelete',
  Tab: 'keyTab',
  Space: 'keySpace',
  Home: 'keyHome',
  End: 'keyEnd',
  PageUp: 'keyPageUp',
  PageDown: 'keyPageDown',
};

/**
 * @summary Shows a keyboard key or shortcut, written once and formatted for the platform.
 * @customElement l-kbd
 *
 * @slot - The key, shown as written. Shown only when `shortcut` is not set, so it can hold a fallback before the script loads.
 */
export class Kbd extends LuxenElement {
  static override styles = [hostStyles, visuallyHiddenStyles, styles];

  /**
   * The shortcut to show, its modifiers then its key joined by `+`
   * (`Mod+Shift+D`), as `aria-keyshortcuts` writes it. `Mod` is ⌘ on Apple
   * platforms and Ctrl elsewhere; the usual names (`Ctrl`, `Cmd`, `Esc`, `Del`)
   * are read too, in any case. A shortcut with an unknown modifier (`Fn+F5`) is
   * shown as written. Of several combinations separated by a space, only the
   * first is shown.
   */
  @property()
  accessor shortcut = '';

  /**
   * The platform whose notation to use: `apple` (`⇧⌘D`) or `other`
   * (`Ctrl+Shift+D`). Detected from the browser when not set.
   */
  @property()
  accessor platform: KbdPlatform | undefined;

  private _localize = new LocalizeController(this);

  private _spokenName(key: string, apple: boolean): string | undefined {
    const term = SPOKEN[key];
    if (!term) return undefined;
    return this._localize.term(Array.isArray(term) ? term[apple ? 0 : 1] : term);
  }

  override render() {
    const apple = this.platform ? this.platform === 'apple' : isApplePlatform();
    const [combo] = parseShortcut(this.shortcut ?? '', apple);
    if (!combo?.key) return html`<slot></slot>`;
    const spoken = spokenShortcut(combo, (key) => this._spokenName(key, apple), apple);
    // Glyphs (⇧⌘, arrows) are missing from most monospace fonts, whose
    // fallback draws them tiny: they take the system font instead.
    const shown = displayShortcut(combo, apple)
      .split(SHORTCUT_GLYPHS)
      .map((text, i) =>
        i % 2
          ? html`<span class="glyphs"
              >${text
                .split(/(↩)/)
                .map((glyph, j) =>
                  j % 2 ? html`<span class="return">${glyph}</span>` : glyph,
                )}</span
            >`
          : text,
      );
    // No whitespace between the nodes: it would show inside the key.
    return html`<span aria-hidden="true">${shown}</span
      ><span class="spoken"><span class=${cls('visually-hidden')}>${spoken}</span></span>`;
  }
}
