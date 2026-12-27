import { unsafeCSS } from 'lit';
import { property } from 'lit/decorators.js';
import hostStyles from '../../shared/styles/host.styles.js';
import { Dialog } from '../dialog/dialog.js';
import dialogStyles from '../dialog/dialog.styles.js';
import rawDrawerStyles from './drawer.shadow.css?inline';

const drawerStyles = unsafeCSS(rawDrawerStyles);

export type DrawerPlacement = 'start' | 'end' | 'top' | 'bottom';

/**
 * @summary Shows content, such as navigation or filters, at the edge of the screen, over the page.
 *
 * A drawer that slides in from a screen edge. Extends `<l-dialog>`.
 *
 * Open and close by toggling the `open` property (or the `--show` / `--hide`
 * Invoker commands). Always opens as modal.
 *
 * @slot - Body content.
 * @slot title - Custom heading element. Overrides the default `<h2>` rendered from the `title` property. Also provides the dialog's accessible name.
 * @slot close - Close button (typically `<button class="l-close">`).
 * @slot footer - Footer actions.
 *
 * @csspart dialog - The native `<dialog>` element.
 * @csspart header - The header wrapper containing the title and close slot.
 * @csspart title - The drawer title heading.
 * @csspart body - The body wrapper around the default slot.
 * @csspart footer - The footer wrapper around the footer slot.
 *
 * @cssproperty [--size=20rem] - Drawer size on the axis perpendicular to its edge (width for `start`/`end`, height for `top`/`bottom`), never larger than the screen. A length or a percentage, not a keyword such as `auto`.
 * @cssproperty [--border-radius=0.375rem] - Drawer border radius on the inner edges (all corners when `inset`).
 * @cssproperty [--inset-gap=1rem] - Gap between the drawer and the viewport edges when `inset` is set. A length with its unit: write `0px`, not `0`.
 * @cssproperty [--shadow=none] - Drop shadow of the panel (any `box-shadow` value). With `inset`, the panel casts `var(--l-shadow-lg)` unless you set it.
 * @cssproperty [--show-duration=300ms] - Open transition duration.
 * @cssproperty [--hide-duration=200ms] - Close transition duration.
 * @cssproperty [--easing=cubic-bezier(0.32, 0.72, 0, 1)] - Timing function of the open and close transitions, backdrop included.
 * @cssproperty --backdrop-color - Backdrop color.
 * @omitCssProperty --width
 *
 * @event show - Fired when the drawer is about to open. Cancelable — call `event.preventDefault()` to keep it closed.
 * @event after-show - Fired after the open animation completes. Not cancelable.
 * @event hide - Fired when the drawer is about to close. Cancelable — call `event.preventDefault()` to keep it open. The browser still closes it when Escape is pressed several times in a row, and so does the closing of an enclosing dialog or drawer.
 * @event after-hide - Fired after the close animation completes. Not cancelable.
 *
 * @command --show - Sets `open = true`.
 * @command --hide - Sets `open = false`.
 *
 * @customElement l-drawer
 */
export class Drawer extends Dialog {
  static override styles = [hostStyles, dialogStyles, drawerStyles];

  // Edge-attached: opt out of the centered modal's stable scrollbar gutter,
  // which would otherwise push the drawer off the actual viewport edge.
  protected override _modalKind = 'edge' as const;

  /** Edge the drawer slides in from; `start` is the inline-start edge. Default `start`. */
  @property({ reflect: true })
  placement?: DrawerPlacement;

  /** Detach the drawer from the viewport edges, floating it with a uniform gap and rounded corners. */
  @property({ type: Boolean, reflect: true })
  inset = false;
}
