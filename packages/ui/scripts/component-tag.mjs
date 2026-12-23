/**
 * Matches a self-closing docs component (`<ApiTable … />`), its attributes as
 * the first group. A quoted value may hold a `>`: a `:data` row that names a
 * tag (`<l-toast>`) must not end the match, or the component goes unconverted
 * and is then stripped from the skill template without an error.
 *
 * @param {string} name - The component, as written in the page.
 * @returns {RegExp}
 */
export const componentTag = (name) =>
  new RegExp(String.raw`<${name}\s+((?:"[^"]*"|'[^']*'|[^>"'])*?)\/>`, 'g');
