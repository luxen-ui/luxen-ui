/**
 * `::: tip`, `::: info`, `::: warning` and `::: danger` render as an
 * `<l-alert>`, so the docs show their callouts with the element they
 * document. The markdown is unchanged (it is also the skill source); only
 * VitePress's rendering of these containers is replaced.
 *
 *   ::: warning Don't treat it as protection   →   <l-alert variant="warning">
 *   …                                                <span class="l-alert-title">…</span>
 *   :::                                              …
 *                                                  </l-alert>
 */

const CALLOUTS = {
  tip: { icon: 'lucide:lightbulb' },
  info: { variant: 'info' },
  warning: { variant: 'warning' },
  danger: { variant: 'danger' },
};

export function calloutsPlugin(md) {
  for (const [name, { variant, icon }] of Object.entries(CALLOUTS)) {
    md.renderer.rules[`container_${name}_open`] = (tokens, index) => {
      const title = tokens[index].info.trim().slice(name.length).trim();
      const attrs = [
        'class="doc-callout"',
        variant && `variant="${variant}"`,
        icon && `icon="${icon}"`,
      ].filter(Boolean);
      return (
        `<l-alert ${attrs.join(' ')}>\n` +
        (title ? `<span class="l-alert-title">${md.renderInline(title)}</span>\n` : '')
      );
    };
    md.renderer.rules[`container_${name}_close`] = () => '</l-alert>\n';
  }
}
