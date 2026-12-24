// The site's search: VitePress's own index of every page section (`search` in
// config.js), with a ranking and a shape of results of our own.
import localSearchIndex from '@localSearchIndex';
import { loadLocalSearchIndex } from 'vitepress/dist/client/theme-default/support/local-search.js';

const MAX_RESULTS = 16;
const MAX_NAMED = 5;
/** Every release mentions most elements: a few of them, not a screenful. */
const MAX_RELEASES = 3;

/** The index, fetched on the first search. */
export async function loadIndex() {
  const load = localSearchIndex.root;
  return load ? loadLocalSearchIndex((await load()).default) : null;
}

const parse = (html) => new DOMParser().parseFromString(html, 'text/html').body;

/**
 * What the sidebar says of each page, by path: its name, the group it is in
 * and, for an element, its tag and its type.
 */
export function readPages(sidebar) {
  const pages = new Map();
  const visit = (item, section) => {
    const label = parse(item.text);
    const element = label.querySelector('.sidebar-el');
    if (item.link) {
      pages.set(item.link, {
        name: (element?.querySelector('.sidebar-el-name') ?? label).textContent.trim(),
        section,
        tag: element?.querySelector('.sidebar-el-tag').textContent,
        type: element?.dataset.type,
      });
    }
    for (const child of item.items ?? []) visit(child, section);
  };
  for (const group of sidebar) {
    const heading = parse(group.text);
    heading.querySelector('.sidebar-count')?.remove();
    for (const item of group.items) visit(item, heading.textContent.trim());
  }
  return pages;
}

/** `<l-select>` and `l-select` are the Select page: neither the brackets nor the prefix are in its name. */
export const normalize = (query) =>
  query
    .toLowerCase()
    .replace(/[<>]/g, ' ')
    .replace(/(^|\s)l-/g, '$1')
    .replace(/[\s-]+/g, ' ')
    .trim();

/** A title of the index is HTML whose tags are gone but not the entities; the element's tag closes the page's title. */
const plain = (title) => parse(title).textContent.trim();
const withoutTag = (title) => plain(title).replace(/(\s*<[^>]+>)+$/, '');

const kindOf = (path, page) => {
  if (page?.tag) return 'Elements';
  return path.startsWith('/resources/changelog') ? 'Changelog' : 'Guides';
};

/**
 * The pages whose name the query starts, or starts a word of: what most
 * readers look for, and a name is too short for the index to rank it first.
 */
function pagesNamed(query, pages) {
  // Without its last letter, a word also finds "Theming" from "theme" and
  // "Dialog" from "dialogs".
  const start = query.length > 4 ? query.slice(0, -1) : query;
  const rank = (name) => {
    if (name === query) return 0;
    if (name.startsWith(start)) return 1;
    return name.includes(` ${start}`) ? 2 : 3;
  };
  return [...pages]
    .map(([path, { name }]) => ({ path, rank: rank(normalize(name)) }))
    .filter((page) => page.rank < 3)
    .toSorted((a, b) => a.rank - b.rank)
    .slice(0, MAX_NAMED)
    .map(({ path }) => path);
}

/** How much a result counts beside the others, whatever words it holds. */
function weigh(id, term, { titles }) {
  if (id.startsWith('/resources/changelog')) return 0.5;
  // Long pages of source code, which hold every word.
  if (id.startsWith('/showcase')) return 0.3;
  // The top of a page, where its subject is.
  return titles.length ? 1 : 2;
}

function searchIndex(index, query) {
  const options = {
    boostDocument: weigh,
    // A release is looked up by its number, which code samples are full of.
    ...(/^v?\d+\.\d/.test(query) && { fields: ['title'] }),
  };
  // Every word as typed, else with a typo, else any of the words: "date picker"
  // must not find "data" first.
  for (const attempt of [{ combineWith: 'AND', fuzzy: false }, { combineWith: 'AND' }, {}]) {
    const hits = index.search(query, { ...options, ...attempt });
    if (hits.length) return hits;
  }
  return [];
}

/**
 * The results of a query, in groups, the group of the best result first:
 * `[{ kind, results: [{ href, isPage, title, context, tag, type }] }]`.
 */
export function search(index, text, pages) {
  const query = normalize(text);
  if (!query) return [];

  const results = new Map();
  const add = (path, result) => {
    const page = pages.get(path);
    if (results.has(result.href)) return;
    results.set(result.href, {
      kind: kindOf(path, page),
      tag: page?.tag,
      type: page?.type,
      ...result,
    });
  };
  const addPage = (path, title) => {
    const page = pages.get(path);
    add(path, {
      // A page's own heading is its top: no hash.
      href: path,
      isPage: true,
      title: page?.name ?? withoutTag(title),
      context: page && !page.tag ? page.section : '',
    });
  };

  for (const path of pagesNamed(query, pages)) addPage(path);
  for (const { id, title, titles } of searchIndex(index, query)) {
    const [path] = id.split('#');
    if (!titles.length) {
      addPage(path, title);
      continue;
    }
    const [top, ...sections] = titles;
    add(path, {
      href: id,
      isPage: false,
      title: plain(title),
      context: [pages.get(path)?.name ?? withoutTag(top), ...sections.map(plain)].join(' › '),
    });
  }

  const groups = new Map();
  let count = 0;
  for (const result of results.values()) {
    if (count === MAX_RESULTS) break;
    const group = groups.get(result.kind) ?? [];
    if (result.kind === 'Changelog' && group.length === MAX_RELEASES) continue;
    groups.set(result.kind, [...group, result]);
    count++;
  }
  return [...groups].map(([kind, list]) => ({ kind, results: list }));
}

const escape = (word) => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Splits a title around the words of the query: they are the odd items. */
export function splitMatches(title, text) {
  const words = normalize(text).split(' ').filter(Boolean).map(escape);
  if (!words.length) return [title];
  words.sort((a, b) => b.length - a.length);
  return title.split(new RegExp(`(${words.join('|')})`, 'gi'));
}
