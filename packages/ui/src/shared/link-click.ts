import { isApplePlatform } from './shortcut.js';

/**
 * Whether the browser does something else with this click, or this Enter, on a
 * link than going to its page: a new tab (⌘ on Apple platforms, Ctrl
 * elsewhere), a new window (Shift), a download (Alt). The page itself does not
 * move, so there is nothing for the app to route.
 *
 * On Apple platforms, a Ctrl click opens the context menu, but Ctrl + Enter
 * goes to the page.
 */
export function opensElsewhere(e: MouseEvent | KeyboardEvent): boolean {
  if (e.shiftKey || e.altKey) return true;
  if (!isApplePlatform()) return e.ctrlKey;
  return e.metaKey || (e.ctrlKey && e.type !== 'keydown');
}

/**
 * Clicks the link in place of `e`, a click that missed it, with the same keys
 * held. WebKit ignores these keys on a click made by script, so a user's own
 * click has to reach the link.
 */
export function replayClick(link: HTMLAnchorElement, e: MouseEvent) {
  const { view, detail, button, clientX, clientY, screenX, screenY } = e;
  const { metaKey, ctrlKey, shiftKey, altKey } = e;
  link.dispatchEvent(
    new MouseEvent('click', {
      bubbles: true,
      cancelable: true,
      composed: true,
      view,
      detail,
      button,
      clientX,
      clientY,
      screenX,
      screenY,
      metaKey,
      ctrlKey,
      shiftKey,
      altKey,
    }),
  );
}
