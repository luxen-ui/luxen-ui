/**
 * The markdown of the docs renders with Luxen's own elements. The sources are
 * unchanged (they are also the skill source); only VitePress's output is
 * replaced:
 *
 *   ::: details Code       →  <details class="l-disclosure">
 *   ::: code-group         →  <l-tabs>, or a plain title for a single block
 *   | a | table |          →  <table class="l-table"> in its scroll container
 *
 * The callouts (`::: tip`…) have their own plugin, callouts.js.
 */

const TITLE = /\[(.+)\]/;

/** The words of an inline token, without its markup. */
const plainText = ({ children }) =>
  children
    .filter(({ type }) => type === 'text' || type === 'code_inline')
    .map(({ content }) => content)
    .join('')
    .trim();

export function luxenMarkdownPlugin(md) {
  const { rules } = md.renderer;
  const escape = md.utils.escapeHtml;

  rules.container_details_open = (tokens, index) => {
    const title = tokens[index].info.trim().slice('details'.length).trim() || 'Details';
    return (
      '<details class="l-disclosure custom-block details" data-marker-placement="start">' +
      `<summary>${md.renderInline(title)}</summary>\n`
    );
  };

  rules['container_code-group_open'] = (tokens, index, options, env) => {
    const titles = [];
    for (let i = index + 1; tokens[i].type !== 'container_code-group_close'; i += 1) {
      if (tokens[i].type !== 'fence') continue;
      titles.push(tokens[i].info.match(TITLE)?.[1] ?? '');
      // Until <l-tabs> is defined, only the first block shows (_code.css).
      if (titles.length === 1) tokens[i].info += ' active';
    }
    // One block has nothing to switch to: a title, not a lone tab to focus.
    (env.codeGroups ??= []).push(titles.length > 1 ? 'l-tabs' : 'div');
    if (titles.length < 2) {
      const title = escape(titles[0] ?? '');
      return `<div class="vp-code-group"><p class="doc-code-title" data-title="${title}">${title}</p>\n`;
    }
    const tabs = titles.map(
      (title, i) =>
        `<button type="button" data-title="${escape(title)}"${i ? '' : ' aria-selected="true"'}>${escape(title)}</button>`,
    );
    return `<l-tabs variant="line" class="vp-code-group"><div>${tabs.join('')}</div>\n`;
  };
  rules['container_code-group_close'] = (tokens, index, options, env) =>
    `</${env.codeGroups.pop()}>\n`;

  // A wide table scrolls: focusable, so that the arrow keys reach its last
  // columns in Safari too, and named by its columns.
  rules.table_open = (tokens, index) => {
    const columns = [];
    for (let i = index + 1; tokens[i].type !== 'thead_close'; i += 1) {
      if (tokens[i].type === 'inline') columns.push(plainText(tokens[i]));
    }
    const name = escape(`Table: ${columns.filter(Boolean).join(', ')}`);
    return (
      `<div class="l-table-scroller doc-table" tabindex="0" role="region" aria-label="${name}">` +
      '<table class="l-table">\n'
    );
  };
  rules.table_close = () => '</table></div>\n';
}
