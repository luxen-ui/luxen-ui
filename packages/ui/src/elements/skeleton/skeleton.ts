import { LuxenElement } from '../../shared/luxen-element.js';

/**
 * @summary Shows where content will appear while it loads.
 * @customElement l-skeleton
 *
 * @attribute shape - circle | text — Placeholder shape: `text` is as tall as one line of text, `circle` stands for an avatar. Without it, a block.
 * @attribute animation - pulse | wave | none — Loading animation. Default `pulse`. `pulse` and `wave` stop under `prefers-reduced-motion: reduce`.
 *
 * @cssproperty [--width=100%] - Width. Without it, a circle takes `--height`, or `2.5rem`.
 * @cssproperty [--height=1.2em] - Height. Without it, a circle takes its width, and `shape="text"` the height of one line of text.
 */
export class Skeleton extends LuxenElement {
  override createRenderRoot() {
    return this;
  }

  // The element renders nothing. A Lit update would still leave a comment in
  // it, which a framework hydrating the page reports as a mismatch.
  protected override shouldUpdate(): boolean {
    return false;
  }
}
