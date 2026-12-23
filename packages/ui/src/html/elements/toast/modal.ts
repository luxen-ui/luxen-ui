/** `from` and what is around it as displayed, out of shadow roots and slots. */
function* around(from: Element | null): Generator<Node> {
  let node: Node | null = from;
  while (node) {
    yield node;
    if (node instanceof ShadowRoot) node = node.host;
    else node = (node as Element).assignedSlot ?? node.parentNode;
  }
}

const isModal = (node: unknown): node is HTMLDialogElement =>
  node instanceof HTMLDialogElement && node.matches(':modal');

/**
 * The modal dialog the user is in, or null. The browser makes everything else
 * inert, so whatever point of the screen is tested lands in that dialog or on
 * its backdrop.
 */
export function topModal(): HTMLDialogElement | null {
  let hit = document.elementFromPoint(0, 0);
  while (hit?.shadowRoot) {
    const inner = hit.shadowRoot.elementFromPoint(0, 0);
    if (!inner || inner === hit) break;
    hit = inner;
  }
  for (const node of around(hit)) if (isModal(node)) return node;
  return null;
}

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
