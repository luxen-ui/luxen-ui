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

export function flattenLinks(items) {
  return items.flatMap((item) => [
    ...(item.link ? [{ text: item.text, link: item.link }] : []),
    ...flattenLinks(item.items ?? []),
  ]);
}
