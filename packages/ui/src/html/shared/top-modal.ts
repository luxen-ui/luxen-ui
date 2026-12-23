/** `from` and what is around it as displayed, out of shadow roots and slots. */
function* around(from: Element | null): Generator<Node> {
  let node: Node | null = from;
  while (node) {
    yield node;
    // Not `instanceof`: the element may sit in the document of an iframe.
    if (node.nodeType === Node.DOCUMENT_FRAGMENT_NODE) node = (node as ShadowRoot).host ?? null;
    else node = (node as Element).assignedSlot ?? node.parentNode;
  }
}

/** Whether `target` is a dialog open as a modal. */
export const isModal = (target: EventTarget): target is HTMLDialogElement =>
  (target as Node).nodeName === 'DIALOG' && (target as Element).matches(':modal');

/**
 * The modal dialog the user is in, or null. The browser makes everything else
 * inert and sends every hit test of the screen to that dialog or its backdrop,
 * whichever shadow root holds it, so one point is enough to find it.
 */
export function topModal(doc: Document = document): HTMLDialogElement | null {
  let hit = doc.elementFromPoint(0, 0);
  while (hit?.shadowRoot) {
    const inner = hit.shadowRoot.elementFromPoint(0, 0);
    if (!inner || inner === hit) break;
    hit = inner;
  }
  for (const node of around(hit)) if (isModal(node)) return node;
  return null;
}

/** The modal dialog that makes `el` inert, or null when `el` is inside it. */
export function modalOver(el: Element): HTMLDialogElement | null {
  const modal = topModal(el.ownerDocument);
  return modal && [...around(el)].includes(modal) ? null : modal;
}
