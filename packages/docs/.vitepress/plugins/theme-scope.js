/**
 * Showcase themes apply to the element previews only (theme/themes/index.css).
 *
 * Luxen declares its tokens on :root, and many derive from others:
 * `--l-form-control-value-color: var(--l-color-text-primary)`. A custom
 * property is resolved where it is declared, so a theme that overrides
 * `--l-color-text-primary` in a preview leaves the derived token at the value
 * it got on :root. This plugin reads every derived token from Luxen's own
 * CSS and re-declares it in the previews, where it resolves again against the
 * theme's values. It reads the CSS at build time, so it follows Luxen without
 * a list to maintain.
 *
 * `:where()` keeps the rule below the themes (0,1,0 against 0,3,0): a theme
 * that sets a derived token itself still wins.
 */

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ID = 'virtual:luxen-theme-scope.css';
const RESOLVED = `\0${ID}`;
const SCOPE = ':where(:root[data-theme]) :is(.vp-raw, l-toast, l-stories-viewer)';

/** The `--l-*: …var(--…)…` declarations of every `:root { … }` block. */
export function derivedTokens(css) {
  const declarations = new Map();
  for (const match of css.matchAll(/:root\s*\{/g)) {
    let depth = 1;
    let index = match.index + match[0].length;
    const start = index;
    while (depth > 0 && index < css.length) {
      if (css[index] === '{') depth += 1;
      else if (css[index] === '}') depth -= 1;
      index += 1;
    }
    const body = css.slice(start, index - 1).replace(/\/\*[\s\S]*?\*\//g, '');
    // Split on `;` outside parentheses: values hold `light-dark(a, b)` & co.
    let paren = 0;
    let current = '';
    for (const char of body) {
      if (char === '(') paren += 1;
      if (char === ')') paren -= 1;
      if (char === ';' && paren === 0) {
        const [, name, value] = current.trim().match(/^(--l-[\w-]+)\s*:\s*([\s\S]+)$/) ?? [];
        // A later block may redefine a token as a plain value: drop it then.
        if (name && value.includes('var(--')) declarations.set(name, value.trim());
        else if (name) declarations.delete(name);
        current = '';
      } else current += char;
    }
  }
  return declarations;
}

export function themeScopePlugin() {
  // luxen-ui exports its CSS under the `import` condition only.
  const presetPath = fileURLToPath(import.meta.resolve('luxen-ui/css/preset'));

  return {
    name: 'luxen-docs:theme-scope',
    resolveId: (id) => (id === ID ? RESOLVED : undefined),
    load(id) {
      if (id !== RESOLVED) return undefined;
      this.addWatchFile(presetPath);
      const tokens = derivedTokens(readFileSync(presetPath, 'utf8'));
      const body = [...tokens].map(([name, value]) => `  ${name}: ${value};`).join('\n');
      return `${SCOPE} {\n${body}\n}\n`;
    },
  };
}
