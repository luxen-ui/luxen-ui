import { defineConfig } from 'vitepress';
import tailwindcss from '@tailwindcss/vite';
import { luxenCdnPlugin } from './plugins/luxen-cdn.js';
import { calloutsPlugin } from './plugins/callouts.js';
import { luxenMarkdownPlugin } from './plugins/luxen-markdown.js';
import { docQuicknavPlugin } from './plugins/doc-quicknav.js';
import { themeScopePlugin } from './plugins/theme-scope.js';
import { headScript } from './theme/themes/registry.js';
import { version } from '../../ui/package.json' with { type: 'json' };
import elementRegistry from '../../ui/elements.json' with { type: 'json' };
import { changelogSearchMarkdown } from './components/pages/resources/changelog.data.js';
import { ORIGIN, isUnlisted, seoPageData } from './seo.js';

const CHANGELOG_PAGES = {
  'resources/changelog.md': 'recent',
  'resources/changelog-archive.md': 'archive',
};

// The element's flavor (native, progressive, custom, shadow) comes from the
// registry, so the sidebar mark can't drift from the element's real type.
const TYPES = Object.fromEntries(elementRegistry.elements.map((e) => [e.name, e.type]));

// Filled by el(): the name and tag of each element page, for its <title>.
const ELEMENT_PAGES = {};

function el(name, tag, link) {
  const type = TYPES[link];
  if (!type) throw new Error(`Sidebar: "${link}" is not in packages/ui/elements.json`);
  ELEMENT_PAGES[link] = { name, tag, type };
  return {
    // Plain text, for the accessible name of the row's caret.
    name,
    text:
      `<span class="sidebar-el" data-type="${type}">` +
      `<span class="sidebar-el-name">${name}</span>` +
      `<code class="sidebar-el-tag">${tag}</code>` +
      `</span>`,
    link: `/elements/${link}`,
  };
}

// A group heading with the number of elements it lists, e.g. "Elements 31".
function group(text, items) {
  const count = items.filter((item) => item.text.includes('sidebar-el')).length;
  return {
    text: `${text}<span class="sidebar-count">${count}</span>`,
    collapsed: false,
    items,
  };
}

export default defineConfig({
  title: 'Luxen UI',
  // Light on a first visit, whatever the system prefers; the header's toggle
  // switches, and the choice is kept in localStorage.
  appearance: { initialValue: 'light' },
  titleTemplate: ':title — Luxen UI',
  description:
    'HTML-first design system: accessible UI components built on native HTML, modern CSS and custom elements. Rename the l- prefix to make it yours.',

  // Agent instructions and the README files under public/ are not pages.
  srcExclude: ['**/AGENTS.md', '**/CLAUDE.md', 'public/**'],

  // Internal links already drop `.html`: the sitemap and canonical URLs must
  // name the same URLs.
  cleanUrls: true,

  // Gives each sitemap entry its <lastmod>, and each page's JSON-LD its
  // dateModified. The theme shows no "last updated" line.
  lastUpdated: true,

  sitemap: {
    hostname: ORIGIN,
    transformItems: (items) => items.filter((item) => !isUnlisted(item.url)),
  },

  // Canonical URL, title, description, Open Graph and JSON-LD of each page.
  transformPageData: seoPageData({ elements: ELEMENT_PAGES, version }),

  vite: {
    plugins: [tailwindcss(), luxenCdnPlugin(), themeScopePlugin()],
    // Only the playground imports them, on demand: found then, they would make the
    // dev server reload the page.
    optimizeDeps: {
      include: [
        '@codemirror/lang-css',
        '@codemirror/lang-html',
        '@codemirror/lang-javascript',
        '@codemirror/language',
        '@codemirror/view',
        '@lezer/highlight',
        'codemirror',
      ],
    },
    // Pin a non-default port to avoid collisions with sibling Vite projects.
    // When IPv4 is taken, Vite silently falls back to IPv6-only and Firefox
    // happy-eyeballs hits the half-bound socket → NS_ERROR_NET_RESET.
    server: {
      host: '127.0.0.1',
      // Override with DOCS_PORT to run multiple worktrees side by side.
      port: Number(process.env.DOCS_PORT) || 5273,
      strictPort: true,
    },
    build: {
      assetsInlineLimit: 0,
      // Vite minifies CSS with Lightning CSS, which reads this target, not
      // browserslist. Below light-dark() support, it rewrites light-dark()
      // into variables resolved where they are declared: a `scheme-dark` pane
      // reading an inherited token then stays light in the build while it is
      // dark in dev. These are the first releases with light-dark(), which
      // Luxen's tokens need anyway. (Tailwind's own pass leaves it alone.)
      cssTarget: ['chrome123', 'edge123', 'firefox120', 'safari17.5'],
    },
  },

  vue: {
    template: {
      compilerOptions: {
        isCustomElement: (tag) => tag.startsWith('l-'),
      },
    },
  },

  // https://github.com/vuejs/vitepress/blob/main/src/node/markdown/markdown.ts#L50
  markdown: {
    theme: 'github-dark',
    // VitePress's own replacements, with a lighter comment: its #818e99 is
    // 4.37:1 on our code blocks, under the 4.5:1 of WCAG 1.4.3.
    colorReplacements: {
      'github-dark': {
        '#586069': '#5b93a3',
        '#6a737d': '#8d99a4',
        '#ea4a5a': '#ef5564',
        '#2188ff': '#268bf9',
      },
    },
    defaultHighlightLang: 'html',

    config(md) {
      md.use(calloutsPlugin);
      md.use(luxenMarkdownPlugin);
      md.use(docQuicknavPlugin);
    },

    async shikiSetup(highlighter) {
      await highlighter.loadTheme('dark-plus');
      highlighter.setTheme('dark-plus');
    },
  },

  themeConfig: {
    siteTitle: false,

    search: {
      provider: 'local',
      options: {
        translations: {
          button: {
            buttonText: 'Search documentation…',
            buttonAriaLabel: 'Search documentation',
          },
        },
        // The changelog pages render their entries from a component, which the
        // index never sees: append that text so the changelog stays searchable.
        async _render(src, env, md) {
          // Read by plugins/doc-quicknav.js: its nav is chrome, not content.
          env.searchIndex = true;
          const html = await md.renderAsync(src, env);
          if (env.frontmatter?.search === false) return '';
          const range = CHANGELOG_PAGES[env.relativePath];
          return range ? html + (await md.renderAsync(changelogSearchMarkdown(range), {})) : html;
        },
      },
    },

    socialLinks: [{ icon: 'github', link: 'https://github.com/luxen-ui/luxen-ui' }],

    // The sidebar already lists every docs page, so the nav only carries what
    // the sidebar can't: release and package links.
    nav: [
      {
        text: `v${version}`,
        items: [
          { text: 'Changelog', link: '/resources/changelog' },
          { text: 'npm package', link: 'https://www.npmjs.com/package/luxen-ui' },
          { text: 'Report an issue', link: 'https://github.com/luxen-ui/luxen-ui/issues' },
        ],
      },
    ],

    sidebar: [
      {
        text: 'Getting started',
        collapsed: true,
        items: [
          { text: 'Introduction', link: '/overview/introduction' },
          { text: 'Built on the web platform', link: '/overview/web-platform' },
          {
            text: 'Installation',
            link: '/overview/installation',
            collapsed: true,
            items: [
              { text: 'Vite', link: '/overview/installation/vite' },
              { text: 'Nuxt', link: '/overview/installation/nuxt' },
              { text: 'TanStack Start', link: '/overview/installation/tanstack-start' },
            ],
          },
          { text: 'Using with Tailwind', link: '/overview/using-with-tailwind' },
          { text: 'Using with AI ✧', link: '/resources/agent-skills' },
          {
            text: 'Customizing the <code class="sidebar-inline-code">l-</code> prefix',
            link: '/overview/customizing-prefix',
          },
          { text: 'CLI', link: '/overview/cli' },
        ],
      },
      {
        text: 'Foundations',
        collapsed: true,
        items: [
          { text: 'Design Tokens', link: '/overview/design-tokens' },
          { text: 'Color scheme', link: '/overview/color-scheme' },
          { text: 'Theming', link: '/overview/theming' },
          { text: 'Focus', link: '/foundations/focus' },
          { text: 'Sound', link: '/foundations/sound' },
        ],
      },
      group('Elements', [
        el('Alert', 'l-alert', 'alert'),
        el('Alert dialog', 'l-alert-dialog', 'alert-dialog'),
        el('Avatar', 'l-avatar', 'avatar'),
        el('Badge', 'l-badge', 'badge'),
        el('Breadcrumb', 'nav', 'breadcrumb'),
        el('Button', 'button', 'button'),
        el('Button group', 'l-button-group', 'button-group'),
        el('Calendar', 'l-calendar', 'calendar'),
        {
          ...el('Carousel', 'l-carousel', 'carousel'),
          collapsed: true,
          items: [el('Carousel item', 'l-carousel-item', 'carousel-item')],
        },
        el('Close button', 'button', 'close-button'),
        el('Color scheme icon', 'l-color-scheme-icon', 'color-scheme-icon'),
        {
          ...el('Command', 'l-command', 'command'),
          collapsed: true,
          items: [
            el('Command group', 'l-command-group', 'command-group'),
            el('Command item', 'l-command-item', 'command-item'),
          ],
        },
        el('Data table', 'l-data-table', 'data-table'),
        el('Dialog', 'l-dialog', 'dialog'),
        el('Disclosure', 'details', 'disclosure'),
        el('Divider', 'l-divider', 'divider'),
        el('Drawer', 'l-drawer', 'drawer'),
        {
          ...el('Dropdown', 'l-dropdown', 'dropdown'),
          collapsed: true,
          items: [
            el('Dropdown group', 'l-dropdown-group', 'dropdown-group'),
            el('Dropdown item', 'l-dropdown-item', 'dropdown-item'),
          ],
        },
        el('Icon', 'l-icon', 'icon'),
        el('Kbd', 'l-kbd', 'kbd'),
        el('Popover', 'l-popover', 'popover'),
        el('Progress', 'progress', 'progress'),
        el('Prose editor', 'l-prose-editor', 'prose-editor'),
        el('QR code', 'l-qr-code', 'qr-code'),
        el('Segmented control', 'l-segmented-control', 'segmented-control'),
        el('Skeleton', 'l-skeleton', 'skeleton'),
        el('Spinner', 'l-spinner', 'spinner'),
        el('Sticky bar', 'l-sticky-bar', 'sticky-bar'),
        {
          ...el('Stories', 'l-stories', 'stories'),
          collapsed: true,
          items: [
            el('Story', 'l-story', 'story'),
            el('Stories viewer', 'l-stories-viewer', 'stories-viewer'),
          ],
        },
        el('Tab nav', 'l-tab-nav', 'tab-nav'),
        el('Table', 'table', 'table'),
        el('Tabs', 'l-tabs', 'tabs'),
        el('Tag', 'l-tag', 'tag'),
        el('Toast', 'l-toast', 'toast'),
        el('Tooltip', 'l-tooltip', 'tooltip'),
        {
          ...el('Tree', 'l-tree', 'tree'),
          collapsed: true,
          items: [el('Tree item', 'l-tree-item', 'tree-item')],
        },
      ]),
      group('Forms', [
        { text: 'Overview', link: '/forms/overview' },
        el('Form field', 'l-form-field', 'form-field'),
        el('Checkbox', 'input', 'checkbox'),
        el('Combobox', 'l-combobox', 'combobox'),
        el('File input', 'l-file-input', 'file-input'),
        el('Input', 'input', 'input'),
        el('Number input', 'l-number-input', 'number-input'),
        el('OTP input', 'l-otp-input', 'otp-input'),
        el('Period picker', 'l-period-picker', 'period-picker'),
        el('Radio', 'input', 'radio'),
        el('Radio group', 'fieldset', 'radio-group'),
        el('Rating', 'l-rating', 'rating'),
        el('Select', 'l-select', 'select'),
        el('Slider', 'l-slider', 'slider'),
        el('Switch', 'input', 'switch'),
        el('Textarea', 'textarea', 'textarea'),
        el('Tree select', 'l-tree-select', 'tree-select'),
      ]),
      {
        text: 'Attributes',
        collapsed: false,
        items: [el('Deferred links', 'a data-deferred-to', 'deferred-links')],
      },
      {
        text: 'Resources',
        collapsed: false,
        items: [
          { text: 'Changelog', link: '/resources/changelog' },
          { text: 'Showcase', link: '/showcase/' },
        ],
      },
    ],
  },

  head: [
    ['link', { rel: 'icon', href: '/logos/luxen.svg', type: 'image/svg+xml' }],
    ['link', { rel: 'preconnect', href: 'https://fonts.googleapis.com' }],
    ['link', { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' }],
    [
      'link',
      {
        rel: 'stylesheet',
        href: 'https://fonts.googleapis.com/css2?family=Inter:opsz,wght@14..32,400..700&family=JetBrains+Mono:wght@400..700&family=Sora:wght@400;500;600;700&display=swap',
        crossorigin: '',
      },
    ],
    // Re-apply the saved showcase theme (and load its fonts) before first
    // paint, so a themed visitor never sees the default flash in.
    ['script', {}, headScript],
    // Site-wide: the same on every page. Everything that names one page
    // (canonical, og:url, og:title, descriptions, JSON-LD) comes from seo.js.
    ['meta', { property: 'og:site_name', content: 'Luxen UI' }],
    ['meta', { property: 'og:image', content: `${ORIGIN}/og.png` }],
    ['meta', { property: 'og:image:width', content: '1200' }],
    ['meta', { property: 'og:image:height', content: '630' }],
    ['meta', { property: 'og:image:type', content: 'image/png' }],
    ['meta', { property: 'og:image:alt', content: 'Luxen UI — HTML-first design system' }],
    ['meta', { name: 'twitter:card', content: 'summary_large_image' }],
    ['meta', { name: 'twitter:image', content: `${ORIGIN}/og.png` }],
  ],
});
