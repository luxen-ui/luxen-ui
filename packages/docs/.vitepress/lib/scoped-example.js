/**
 * An example whose CSS customizes an element for a whole app: the Code block shows
 * the CSS as the reader writes it, and the preview must not restyle the docs page.
 * The CSS comes from its own file, or from the `<style>` at the top of a short example.
 *
 * `@scope` with no selector takes the parent of the `<style>` as its root, here the
 * box `<ComponentWrapper>` puts the example in.
 */
export const scopedExample = (html, css) =>
  css
    ? `<style>@scope {\n${css}}</style>\n${html}`
    : html.replace(/<style>([\s\S]*?)<\/style>/, '<style>@scope {$1}</style>');
