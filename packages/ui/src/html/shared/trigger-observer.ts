/**
 * Tells an element that points at another one by id (`for`) when the page may
 * have changed which element that id names: one added after it, replaced by a
 * framework that renders again, or removed.
 *
 * One `MutationObserver` per root, shared by every subscriber in it. The
 * callback runs on each batch of changes, so it should start with a cheap
 * lookup (`getElementById`) and return when nothing moved.
 */
const watched = new WeakMap<Node, { observer: MutationObserver; callbacks: Set<() => void> }>();

/** Calls `callback` after elements or ids change under `root`. Returns the cleanup. */
export function observeIds(root: Node, callback: () => void): () => void {
  let entry = watched.get(root);
  if (!entry) {
    const callbacks = new Set<() => void>();
    const observer = new MutationObserver(() => {
      for (const run of callbacks) run();
    });
    observer.observe(root, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['id'],
    });
    entry = { observer, callbacks };
    watched.set(root, entry);
  }
  const { observer, callbacks } = entry;
  callbacks.add(callback);
  return () => {
    callbacks.delete(callback);
    if (callbacks.size) return;
    observer.disconnect();
    watched.delete(root);
  };
}
