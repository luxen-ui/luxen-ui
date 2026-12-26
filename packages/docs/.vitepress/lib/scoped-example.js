/**
 * An example whose CSS customizes an element for a whole app: the Code block shows
 * the CSS as the reader writes it, and the preview must not restyle the docs page.
 *
 * `@scope` with no selector takes the parent of the `<style>` as its root, here the
 * box `<ComponentWrapper>` puts the example in.
 */
export const scopedExample = (html, css) => `<style>@scope {\n${css}}</style>\n${html}`;
