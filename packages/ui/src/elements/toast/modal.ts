import { isModal } from '../../shared/top-modal.js';

/**
 * Where to add an element so that it is displayed inside `modal` and still
 * reached by the page's stylesheets: the dialog itself, or the element whose
 * shadow root holds it, through its default slot (`l-dialog`). Null when the
 * shadow root has no such slot.
 */
export function hostOf(modal: HTMLDialogElement): Element | null {
  const root = modal.getRootNode();
  if (!(root instanceof ShadowRoot)) return modal;
  return modal.querySelector('slot:not([name])') ? root.host : null;
}

/** Whether `root` holds an open menu, panel or modal dialog, shadow roots included. */
function holdsOverlay(root: Document | ShadowRoot, except: Element): boolean {
  for (const el of root.querySelectorAll<HTMLElement>('*')) {
    if (except.contains(el)) continue;
    if (isModal(el) || (el.popover === 'auto' && el.matches(':popover-open'))) return true;
    if (el.shadowRoot && holdsOverlay(el.shadowRoot, except)) return true;
  }
  return false;
}

/**
 * Whether the Escape press `e` closes an overlay other than `stack`: one the
 * focus is in, or any that the browser itself closes on Escape.
 */
export function overlayTakesEscape(e: KeyboardEvent, stack: Element): boolean {
  const path = e.composedPath();
  if (path.includes(stack)) return false;
  const focusInOverlay = path.some(
    (node) => isModal(node) || (node instanceof HTMLElement && node.matches(':popover-open')),
  );
  return focusInOverlay || holdsOverlay(document, stack);
}
