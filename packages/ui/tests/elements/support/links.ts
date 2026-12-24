/** Whether the page the tests run in belongs to an Apple platform: ⌘ opens a link in a new tab there, Ctrl elsewhere. */
export const NEW_TAB_KEY = /Mac|iPhone|iPad/.test(navigator.platform) ? 'Meta' : 'Control';

/** The other one of the two, which opens no tab: Enter with it follows the link in the page. */
export const NO_TAB_KEY = NEW_TAB_KEY === 'Meta' ? 'Control' : 'Meta';

export interface FollowedLink {
  href: string;
  /** How the browser would open it: in this page, or elsewhere (a modified or a middle click). */
  where: 'here' | 'elsewhere';
}

/**
 * Records every link the browser is about to follow: a click, or a middle
 * click, that lands on an `<a href>` and that nothing canceled. Those that
 * would open a tab are stopped there. Use `#hash` links: the others really
 * navigate, in place, and `location.hash` then tells it.
 */
export function watchLinks() {
  const followed: FollowedLink[] = [];
  const onClick = (e: MouseEvent) => {
    if (e.type === 'auxclick' && e.button !== 1) return;
    const link = e
      .composedPath()
      .find(
        (node): node is HTMLAnchorElement => node instanceof Element && node.matches('a[href]'),
      );
    if (!link || e.defaultPrevented) return;
    const elsewhere = e.button === 1 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey;
    followed.push({
      href: link.getAttribute('href')!,
      where: elsewhere ? 'elsewhere' : 'here',
    });
    if (elsewhere) e.preventDefault();
  };
  window.addEventListener('click', onClick);
  window.addEventListener('auxclick', onClick);
  return {
    followed,
    stop() {
      window.removeEventListener('click', onClick);
      window.removeEventListener('auxclick', onClick);
      history.replaceState(null, '', location.pathname + location.search);
    },
  };
}
