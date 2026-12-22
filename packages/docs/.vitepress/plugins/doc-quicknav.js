/**
 * Element pages get a quick nav: Examples, Accessibility, API reference.
 *
 * The page stays one flat page, in the order the markdown is written — it is
 * also the source of the agent skill (packages/ui/scripts/prepare-skill-
 * templates.mjs), so it must not change. This markdown-it rule only adds two
 * wrappers around the rendered tokens:
 *
 *   <div class="doc-intro">…title, description, hero snippet…</div>
 *   <l-tab-nav class="doc-quicknav vp-raw">
 *     <nav aria-label="Page sections">
 *       <ul>
 *         <li><a href="#options" target="_self" data-section="examples" aria-current="location">Examples</a></li>
 *         <li><a href="#accessibility" target="_self" data-section="accessibility">Accessibility</a></li>
 *         <li><a href="#api-reference" target="_self" data-section="api">API reference</a></li>
 *       </ul>
 *       <span class="l-tab-nav-indicator" aria-hidden="true"></span>
 *     </nav>
 *   </l-tab-nav>
 *   …every section, unchanged…
 *
 * Each top-level `##` belongs to the section its heading names; everything
 * else is an example. A link points at the first heading of its section.
 * `<l-tab-nav>` marks the link of the section in view; the nav sticks under
 * the header, and theme/support/doc-quicknav.js scrolls on click.
 *
 * - The indicator span is written here rather than left to the element: Vue
 *   hydrates this markup, and finds no child it did not render. After the
 *   list, as the element does: the stylesheet then stops the list from
 *   drawing a second indicator.
 * - `vp-raw` keeps the prose styles of `.vp-doc` (list markers, item spacing,
 *   underlined links) off the element.
 */

const SECTIONS = [
  { id: 'examples', label: 'Examples' },
  { id: 'accessibility', label: 'Accessibility' },
  { id: 'api', label: 'API reference' },
];

const tabOf = (title) => {
  const text = title.trim().toLowerCase();
  if (text === 'accessibility') return 'accessibility';
  if (text === 'api reference') return 'api';
  return 'examples';
};

export function docQuicknavPlugin(md) {
  md.core.ruler.push('luxen_doc_quicknav', (state) => {
    const path = state.env?.relativePath ?? '';
    // Not in the search index (config.js): every element page would match
    // "Accessibility" and "API reference" in its title section.
    if (!path.startsWith('elements/') || state.env?.searchIndex) return;

    const tokens = state.tokens;
    const sections = [];
    tokens.forEach((token, index) => {
      if (token.type === 'heading_open' && token.tag === 'h2' && token.level === 0) {
        sections.push({ index, tab: tabOf(tokens[index + 1]?.content ?? '') });
      }
    });

    const used = SECTIONS.filter((tab) => sections.some((section) => section.tab === tab.id));
    if (used.length < 2) return;

    const html = (content) => {
      const token = new state.Token('html_block', '', 0);
      token.content = `${content}\n`;
      return token;
    };

    // VitePress's anchor rule has already given every heading its id.
    const links = used.map((tab, index) => {
      const first = sections.find((section) => section.tab === tab.id);
      const id = tokens[first.index].attrGet('id');
      // `target="_self"` keeps VitePress's router off these links: it would
      // jump to the section and cut the quick nav's smooth scroll short. The
      // first link is current until the element follows the scroll.
      const current = index === 0 ? ' aria-current="location"' : '';
      return `<li><a href="#${id}" target="_self" data-section="${tab.id}"${current}>${tab.label}</a></li>`;
    });

    const intro = tokens.slice(0, sections[0].index);
    state.tokens = [
      html('<div class="doc-intro">'),
      ...intro,
      html('</div>'),
      html(
        `<l-tab-nav class="doc-quicknav vp-raw"><nav aria-label="Page sections">` +
          `<ul>${links.join('')}</ul>` +
          `<span class="l-tab-nav-indicator" aria-hidden="true"></span></nav></l-tab-nav>`,
      ),
      ...tokens.slice(sections[0].index),
    ];
  });
}
