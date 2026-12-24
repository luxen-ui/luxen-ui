/** The children of `node` as displayed: shadow root first, slots resolved. */
function flatChildren(node: Element): Iterable<Element> {
  if (node.shadowRoot) return node.shadowRoot.children;
  if (node instanceof HTMLSlotElement) {
    const assigned = node.assignedElements();
    if (assigned.length) return assigned;
  }
  return node.children;
}

/**
 * Whether Tab may stop on `el`. A cheap filter, too wide on purpose: `tabIndex`
 * is 0 for a link without `href` or a disabled button, which `focus()` then
 * refuses. `[contenteditable]` is the one tab stop that reports -1.
 */
function mayTakeTabStop(el: Element): el is HTMLElement {
  if (!('tabIndex' in el) || !('focus' in el)) return false;
  if ((el as HTMLElement).tabIndex >= 0) return true;
  return el.matches('[contenteditable]:not([contenteditable="false"], [tabindex])');
}

/**
 * Where text is typed: browsers show the ring there however the focus came, so
 * that the reader sees where the text will go.
 */
const TEXT_ENTRY =
  'input:not([type="checkbox"], [type="radio"], [type="range"], [type="color"], [type="file"], [type="button"], [type="submit"], [type="reset"], [type="image"]), textarea, [contenteditable]';

/**
 * Focuses the first descendant of `root` that Tab would reach, in the order
 * displayed: slotted elements where their slot is, and controls inside open
 * shadow roots. Returns whether an element took the focus.
 *
 * Calling `focus()` is the only exact test: the browser itself refuses what is
 * disabled, hidden or inert. It does not scroll.
 *
 * `ring` tells whether the control shows its focus ring (`focusVisible`); a text
 * field always does.
 */
export function focusFirst(root: Element, ring: boolean): boolean {
  for (const el of flatChildren(root)) {
    if (mayTakeTabStop(el)) {
      el.focus({ preventScroll: true, focusVisible: ring || el.matches(TEXT_ENTRY) });
      if (el.matches(':focus')) return true;
    }
    if (focusFirst(el, ring)) return true;
  }
  return false;
}
