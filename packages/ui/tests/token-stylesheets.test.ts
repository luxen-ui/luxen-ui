// Reads the built token stylesheets (`dist/css`, written by `pnpm build`; CI
// builds before it tests).
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vite-plus/test';
import { declaredTokens } from './helpers/declared-tokens';

const CSS = resolve(import.meta.dirname, '../dist/css');
// Every token, from the source files of the design-tokens package.
const tokenList = JSON.parse(
  readFileSync(resolve(import.meta.dirname, '../../design-tokens/dist/json/tokens.json'), 'utf-8'),
) as { name: string; tier: string }[];
const tokensOf = (...files: string[]) => {
  const tokens = new Set<string>();
  for (const file of files) {
    for (const token of declaredTokens(readFileSync(join(CSS, file), 'utf-8'))) tokens.add(token);
  }
  return tokens;
};

describe('luxen-ui/css/tokens splits into primitives, aliases and components', () => {
  it('declares exactly the tokens of its three parts, so the split drops none', () => {
    const whole = tokensOf('tokens.css');
    const parts = tokensOf('tokens/primitives.css', 'tokens/aliases.css', 'tokens/components.css');
    expect(
      [...whole].filter((token) => !parts.has(token)),
      'missing from the parts',
    ).toEqual([]);
    expect(
      [...parts].filter((token) => !whole.has(token)),
      'not in tokens.css',
    ).toEqual([]);
  });

  it('ships every component token in tokens/components', () => {
    const shipped = tokensOf('tokens/components.css');
    const components = tokenList.filter(({ tier }) => tier === 'component').map(({ name }) => name);
    expect(components).not.toEqual([]);
    expect(components.filter((name) => !shipped.has(name))).toEqual([]);
  });

  // Apps use these steps, and the Tailwind utilities made from them, whether or
  // not a semantic token still reads them.
  it('keeps shipping the palette steps no semantic token reads', () => {
    const primitives = tokensOf('tokens/primitives.css');
    for (const step of ['green-600', 'blue-500']) {
      expect(primitives.has(`--l-palette-${step}`), step).toBe(true);
    }
  });
});
