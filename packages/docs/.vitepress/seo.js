// What search engines and AI crawlers read in each page's <head>: its own
// canonical URL, title, description, Open Graph tags and JSON-LD. None of it
// may sit in the site-wide `head` of config.js: one canonical there marks
// every page as a copy of the homepage, and Google then indexes the homepage
// alone.

export const ORIGIN = 'https://luxen-ui.com';
const SITE = 'Luxen UI';
const ORGANIZATION_ID = `${ORIGIN}/#organization`;
const WEBSITE_ID = `${ORIGIN}/#website`;
const SOFTWARE_ID = `${ORIGIN}/#software`;

// Pages kept out of search engines and of the sitemap: internal ones, and the
// showcase apps on their own page (`showcase/<app>/demo`), already shown in
// `showcase/<app>`.
export const isUnlisted = (path) => /^(?:_internal\/|showcase\/[^/]+\/demo\b)/.test(path);

const ENTITIES = { '&lt;': '<', '&gt;': '>', '&amp;': '&', '&quot;': '"', '&#39;': "'" };

// VitePress infers a title from the H1's source, so `&lt;l-badge&gt;` stays
// escaped: the SSR <title> reads fine, but the client sets document.title to
// the raw entities, and Google shows them.
function decodeEntities(text) {
  return text.replace(/&(?:lt|gt|amp|quot|#39);/g, (entity) => ENTITIES[entity]);
}

// `elements/badge.md` → https://luxen-ui.com/elements/badge, `index.md` → /.
function pageUrl(relativePath) {
  return `${ORIGIN}/${relativePath.replace(/(^|\/)index\.md$/, '$1').replace(/\.md$/, '')}`;
}

// The H1 shows only the tag. The title adds the words people search with.
function elementTitle({ name, tag, type }) {
  return type === 'native' ? `${name} <${tag}> in HTML & CSS` : `${name} web component <${tag}>`;
}

function siteGraph({ description, version }) {
  return [
    {
      '@type': 'Organization',
      '@id': ORGANIZATION_ID,
      name: SITE,
      url: `${ORIGIN}/`,
      logo: `${ORIGIN}/logos/luxen.svg`,
      sameAs: ['https://github.com/luxen-ui/luxen-ui', 'https://www.npmjs.com/package/luxen-ui'],
    },
    {
      '@type': 'WebSite',
      '@id': WEBSITE_ID,
      name: SITE,
      url: `${ORIGIN}/`,
      description,
      inLanguage: 'en',
      publisher: { '@id': ORGANIZATION_ID },
    },
    {
      '@type': 'SoftwareSourceCode',
      '@id': SOFTWARE_ID,
      name: SITE,
      description,
      url: `${ORIGIN}/`,
      codeRepository: 'https://github.com/luxen-ui/luxen-ui',
      programmingLanguage: ['HTML', 'CSS', 'TypeScript'],
      runtimePlatform: 'Web browser',
      license: 'https://github.com/luxen-ui/luxen-ui/blob/main/LICENSE',
      version,
      author: { '@id': ORGANIZATION_ID },
    },
  ];
}

/**
 * The `transformPageData` hook of config.js.
 *
 * @param {object} options
 * @param {Record<string, {name: string, tag: string, type: string}>} options.elements
 *   Element pages by slug, from the sidebar.
 * @param {string} options.version The luxen-ui version.
 */
export function seoPageData({ elements, version }) {
  return (pageData, { siteConfig }) => {
    const { relativePath, frontmatter } = pageData;
    const head = (frontmatter.head ??= []);

    if (isUnlisted(relativePath)) {
      head.push(['meta', { name: 'robots', content: 'noindex' }]);
      return;
    }

    const element = relativePath.startsWith('elements/')
      ? elements[relativePath.slice('elements/'.length, -'.md'.length)]
      : undefined;
    if (!frontmatter.title && element) pageData.title = elementTitle(element);
    pageData.title = decodeEntities(pageData.title);

    if (!frontmatter.description) {
      const message = `${relativePath}: no \`description\` in the frontmatter. Search engines and AI answers quote it: write one sentence of 120 to 160 characters.`;
      if (process.env.NODE_ENV === 'production') throw new Error(message);
      siteConfig.logger.warn(message);
    }

    const isHome = relativePath === 'index.md';
    const url = pageUrl(relativePath);
    const description = frontmatter.description ?? siteConfig.site.description;
    const title =
      frontmatter.titleTemplate === false ? pageData.title : `${pageData.title} — ${SITE}`;

    const graph = isHome
      ? siteGraph({ description, version })
      : [
          {
            '@type': 'TechArticle',
            headline: pageData.title,
            description,
            url,
            inLanguage: 'en',
            ...(pageData.lastUpdated && {
              dateModified: new Date(pageData.lastUpdated).toISOString(),
            }),
            isPartOf: { '@id': WEBSITE_ID },
            publisher: { '@id': ORGANIZATION_ID },
            about: { '@id': SOFTWARE_ID },
          },
        ];

    head.push(
      ['link', { rel: 'canonical', href: url }],
      ['meta', { property: 'og:type', content: isHome ? 'website' : 'article' }],
      ['meta', { property: 'og:url', content: url }],
      ['meta', { property: 'og:title', content: title }],
      ['meta', { property: 'og:description', content: description }],
      ['meta', { name: 'twitter:title', content: title }],
      ['meta', { name: 'twitter:description', content: description }],
      [
        'script',
        { type: 'application/ld+json' },
        JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }),
      ],
    );
  };
}
