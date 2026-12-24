import { property } from 'lit/decorators.js';
import { LuxenElement } from '../../shared/luxen-element.js';

export type DividerOrientation = 'horizontal' | 'vertical';

/**
 * @summary Separates groups of content with a line.
 *
 * @example <l-divider></l-divider>
 * @example <l-divider>OR</l-divider>
 *
 * @slot - Text shown in the middle of the line. Wrap it in one `<span>` when it holds other elements.
 *
 * @cssproperty [--color=var(--l-color-divider)] - Color of the line.
 * @cssproperty [--thickness=1px] - Thickness of the line.
 * @cssproperty [--spacing=var(--l-spacing-4)] - Space on each side of the line: above and below it, or left and right with `orientation="vertical"`. Tailwind CSS uses the same name for its spacing scale, so its margin utilities (`mt-4`) give a wrong size on the element itself: set `--spacing` instead.
 *
 * @customElement l-divider
 */
export class Divider extends LuxenElement {
  // Nothing to render: a detached root keeps Lit's marker comments out of the
  // text, which a framework may rewrite as a whole (`textContent = …`).
  override createRenderRoot() {
    return document.createDocumentFragment();
  }

  /** Direction of the line. A vertical one is as tall as the row it sits in. */
  @property({ reflect: true })
  orientation: DividerOrientation = 'horizontal';

  private _observer = new MutationObserver(() => this._syncRole());

  override connectedCallback() {
    super.connectedCallback();
    this._syncRole();
    this._observer.observe(this, { childList: true, characterData: true, subtree: true });
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this._observer.disconnect();
  }

  override updated() {
    this._syncRole();
  }

  /**
   * A line alone is a separator. With text it takes no role: the children of a
   * separator are presentational, so its text might not be read.
   * A role the page wrote (`none`) is left alone.
   */
  private _syncRole() {
    const role = this.getAttribute('role');
    if (role === null || role === 'separator') {
      if (this.textContent?.trim()) this.removeAttribute('role');
      else this.setAttribute('role', 'separator');
    }
    if (this.orientation === 'vertical' && this.getAttribute('role') === 'separator') {
      this.setAttribute('aria-orientation', 'vertical');
    } else {
      this.removeAttribute('aria-orientation');
    }
  }
}
