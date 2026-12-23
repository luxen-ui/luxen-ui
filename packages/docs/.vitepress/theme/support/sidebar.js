// Sidebar helpers for the docs layout.
//
// `themeConfig.sidebar` is either one list of groups, or one list per section
// keyed by path prefix — `{ '/blocks/': […], '/': […] }` — which is how a new
// section (blocks, templates) gets its own sidebar without touching the theme.

const clean = (path) =>
  `/${path}`
    .replace(/\/{2,}/g, '/')
    .replace(/(?:index)?\.(?:md|html)$/, '')
    .replace(/(.)\/$/, '$1');

export function resolveSidebar(config, path) {
  if (!config) return [];
  if (Array.isArray(config)) return config;
  const current = clean(path);
  const key = Object.keys(config)
    .toSorted((a, b) => b.length - a.length)
    .find((prefix) => current.startsWith(clean(prefix)));
  return key ? config[key] : [];
}

export const isActiveLink = (path, link) => Boolean(link) && clean(path) === clean(link);

export const containsActive = (path, item) =>
  isActiveLink(path, item.link) || (item.items ?? []).some((child) => containsActive(path, child));

// The box that scrolls an element: an ancestor, or a part of the shadow root
// it is slotted in (the body of the menu drawer).
function scrollerOf(element) {
  let node = element;
  while (node) {
    node = node.assignedSlot ?? node.parentElement ?? node.getRootNode().host;
    if (node && /auto|scroll/.test(getComputedStyle(node).overflowY)) return node;
  }
  return null;
}

/**
 * Center the current page's row in the sidebar when it is out of sight. Moves
 * that one box, where `scrollIntoView()` could also scroll the page.
 */
export function revealActiveRow(nav) {
  const row = nav.querySelector('.sidebar-row.is-active');
  const scroller = row && scrollerOf(row);
  if (!scroller) return;
  const box = scroller.getBoundingClientRect();
  const { top, bottom, height } = row.getBoundingClientRect();
  if (top >= box.top && bottom <= box.bottom) return;
  scroller.scrollTop += top - box.top - (scroller.clientHeight - height) / 2;
}

export function flattenLinks(items) {
  return items.flatMap((item) => [
    ...(item.link ? [{ text: item.text, link: item.link }] : []),
    ...flattenLinks(item.items ?? []),
  ]);
}
