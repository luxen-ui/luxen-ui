// Not a custom element: the behavior belongs to the links themselves, so no
// tag sits between them and their parent. One set of listeners on the document
// covers every `a[data-deferred-to]`, in open shadow roots and added later too.
import { REVEAL_EVENTS, reveal } from './deferred-links.js';

// A server has no document: importing the module there does nothing.
if (typeof document !== 'undefined') {
  for (const type of REVEAL_EVENTS) {
    document.addEventListener(type, reveal, { capture: true, passive: true });
  }
}
