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

/**
 * The modal dialog that makes `el` inert, or null. The browser sends every hit
 * test of the screen to the open modal or its backdrop, whichever shadow root
 * holds it, so one point is enough to find it.
 */
export function modalOver(el: Element): HTMLDialogElement | null {
  let hit = el.ownerDocument.elementFromPoint(0, 0);
  while (hit?.shadowRoot) {
    const inner = hit.shadowRoot.elementFromPoint(0, 0);
    if (!inner || inner === hit) break;
    hit = inner;
  }
  for (const node of around(hit)) {
    if (node.nodeName !== 'DIALOG' || !(node as Element).matches(':modal')) continue;
    return [...around(el)].includes(node) ? null : (node as HTMLDialogElement);
  }
  return null;
}
