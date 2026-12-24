import { decodeSafeUrl } from './encoding.js';

/** The attribute that holds a link's encoded URL. */
const ATTRIBUTE = 'data-deferred-to';

/**
 * Every event that comes before a link is followed, opened or copied:
 * - `focusin`: a keyboard user tabs to the link;
 * - `pointerover`: a mouse, a pen or a finger reaches it, before a click, a
 *   tap, a middle click, a modifier click, a long press or the context menu.
 *   Pointer Events fire it for touch too, before `pointerdown`, so no
 *   `touchstart` listener is needed;
 * - `click`: a screen reader user presses Enter on a link they are reading,
 *   with no focus first.
 */
export const REVEAL_EVENTS = ['focusin', 'pointerover', 'click'] as const;

/** The refused value of each link already warned about: a hover fires many events. */
const warned = new WeakMap<Element, string>();

function warnRefused(link: Element, value: string): void {
  if (warned.get(link) === value) return;
  warned.set(link, value);
  console.warn(
    `[luxen-ui] deferred-links: the value of \`${ATTRIBUTE}\` is not the base64 or xor of an ` +
      '`http:`, `https:`, `mailto:`, `tel:` or relative URL, so the link keeps its `href`.',
    link,
  );
}

/**
 * Puts the URL of the link under the event in its `href`. Meant for the
 * capture phase on the document, so the `href` is set before a click's
 * navigation reads it.
 */
export function reveal(event: Event): void {
  // composedPath, not `target.closest()`: for a link in an open shadow root,
  // the document sees the shadow host as the target.
  for (const node of event.composedPath()) {
    if (!(node instanceof Element)) continue;
    if (node.localName !== 'a' || !node.hasAttribute(ATTRIBUTE)) continue;

    // The encoding, base64 or xor, is read from the value itself.
    const value = node.getAttribute(ATTRIBUTE) ?? '';
    const url = decodeSafeUrl(value);
    if (!url) {
      warnRefused(node, value);
      return;
    }
    // setAttribute, not `href =`: an SVG link's `href` property is read-only.
    node.setAttribute('href', url);
    node.removeAttribute(ATTRIBUTE);
    return;
  }
}
