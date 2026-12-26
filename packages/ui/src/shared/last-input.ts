export type LastInput = 'keyboard' | 'pointer';

/** `undefined` until the watch starts, `null` while nothing tells. */
let last: LastInput | null | undefined;
const followers = new Set<(input: LastInput) => void>();

const record = (input: LastInput) => {
  last = input;
  for (const follower of followers) follower(input);
};

/**
 * What was used before the watch started, for code loaded by the very click that
 * needs it. A pointer, when it left the focus on an element (no
 * `:focus-visible`) and no key was pressed since the page opened. In doubt,
 * `null`: a ring too many after a click, never one missing after a key. Safari
 * always leaves a doubt, as a click focuses no button there.
 */
function guess(): LastInput | null {
  let el = document.activeElement;
  while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement;
  if (!el || el === document.body || el.matches(':focus-visible')) return null;
  // Missing in the browsers that lack the Event Timing API.
  const counts = (performance as Partial<Performance>).eventCounts;
  return counts && !counts.get('keydown') ? 'pointer' : null;
}

/**
 * Watch what the user acts with, once per page. Called when an element is
 * registered, not only when one connects: a palette is often added to the page
 * by the very click that opens it. In the capture phase, so a handler that stops
 * the event still counts.
 */
export function watchLastInput(): void {
  if (last !== undefined || typeof window === 'undefined') return;
  last = guess();
  window.addEventListener(
    'keydown',
    (e) => {
      // A modifier alone is no keyboard use: it may start a ⌘ click.
      if (!['Shift', 'Control', 'Alt', 'Meta'].includes(e.key)) record('keyboard');
    },
    true,
  );
  window.addEventListener('pointerdown', () => record('pointer'), true);
}

/**
 * Calls `follower` with each key or press, and at once with the last one if it is
 * known. Reading it on `focus` would not do: a listener of the page may hear the
 * key first, and move the focus before it is recorded here. Returns the function
 * that stops it.
 */
export function followLastInput(follower: (input: LastInput) => void): () => void {
  watchLastInput();
  followers.add(follower);
  if (last) follower(last);
  return () => followers.delete(follower);
}
