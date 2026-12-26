// Shared trusted-event user simulator (CDP-backed) for browser-mode component
// tests. Use for all test interactions.
//
// vite-plus (since 0.2 / vitest 4) exports the `userEvent` singleton from the
// browser context, so we can re-export it directly. (Earlier 0.1.x releases only shipped
// a runtime `createUserEvent()` factory that was missing from the types, which
// required a dynamic-import workaround here.)
import { userEvent } from 'vite-plus/test/browser/context';

export { userEvent };

/**
 * Presses Tab from a button put at the start of `container`, the way a
 * keyboard user arrives, then removes the button. Use it for a test's first
 * key press: a bare first Tab in a file does not always reach the test frame
 * in Firefox on CI, and the click puts the keyboard focus in it.
 *
 * Needed too when the previous test hid or removed the focused control: once a
 * frame is painted, WebKit forgets where the focus was, and the next bare Tab
 * leaves the test frame. Every later Tab does the same, until a click.
 */
export async function tabInto(container: HTMLElement): Promise<void> {
  const before = document.createElement('button');
  before.textContent = 'Before';
  container.prepend(before);
  await userEvent.click(before);
  await userEvent.tab();
  before.remove();
}

/**
 * Rests the mouse in a corner of the page. It stays where the previous test
 * clicked, the test of another file included, and what mounts under it is
 * hovered: a table row takes its tint, an autoplaying carousel waits.
 */
export async function moveMouseAway(): Promise<void> {
  const corner = document.createElement('div');
  corner.style.cssText = 'position: fixed; right: 0; bottom: 0; width: 8px; height: 8px';
  document.body.append(corner);
  await userEvent.hover(corner);
  corner.remove();
}
