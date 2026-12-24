/*
 * generate-element-lists.mjs — write the lists of elements the source needs
 * from elements.json, between `#region generated` markers:
 *
 *   - src/registry.ts → `ElementBaseName`, the names `define()` and `tagName()` accept
 *   - vite-plugin.ts  → `ELEMENT_CLASSES`, the class `emitTypes` imports for each element
 *   - the docs theme  → the script (index.js) and the styles (tailwind.css) of every element
 *
 * Generated in place rather than read at runtime: a type needs its names
 * written out, the Vite plugin compiles on its own, without `src/`, and
 * Tailwind reads its `@import`s from disk.
 *
 * Modes:
 *   node scripts/generate-element-lists.mjs --write   update the files in place
 *   node scripts/generate-element-lists.mjs --check   exit 1 if a file is stale
 */
import { existsSync } from 'node:fs';
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const fileOf = (path) => fileURLToPath(new URL(`../${path}`, import.meta.url));

const REGION =
  '#region generated from elements.json by packages/ui/scripts/generate-element-lists.mjs';
const END_REGION = '#endregion generated';

/** `color-scheme-icon` → `ColorSchemeIcon`, unless the entry names its class. */
const classOf = ({ name, className }) =>
  className ?? name.replace(/(?:^|-)(\w)/g, (_match, letter) => letter.toUpperCase());

const { elements } = JSON.parse(await readFile(fileOf('elements.json'), 'utf-8'));
const customElements = elements.filter(({ kind }) => kind === 'element');

const names = customElements.flatMap(({ name, alsoDefines = [] }) => [name, ...alsoDefines]);
const classes = customElements.map((element) => {
  const key = element.name.includes('-') ? `'${element.name}'` : element.name;
  return `  ${key}: '${classOf(element)}',`;
});

const has = (name, file) => existsSync(fileOf(`src/elements/${name}/${file}`));

const scripts = elements
  .filter(({ name }) => has(name, 'index.ts'))
  .map(({ name }) => `      void import('luxen-ui/${name}');`);

const styles = elements.flatMap(({ name, appearances }) => {
  if (appearances) return appearances.map((appearance) => `${name}/${appearance}`);
  return has(name, `${name}.css`) ? [name] : [];
});

const LISTS = {
  'src/registry.ts': `export type ElementBaseName =\n${names.map((name) => `  | '${name}'`).join('\n')};`,
  'vite-plugin.ts': `export const ELEMENT_CLASSES: Record<string, string> = {\n${classes.join('\n')}\n};`,
  '../docs/.vitepress/theme/index.js': scripts.join('\n'),
  '../docs/.vitepress/theme/tailwind.css': styles
    .map((path) => `@import 'luxen-ui/css/${path}';`)
    .join('\n'),
};

const mode = process.argv[2];
if (mode !== '--write' && mode !== '--check') {
  console.error('Usage: node scripts/generate-element-lists.mjs --write | --check');
  process.exit(1);
}

const results = await Promise.all(
  Object.entries(LISTS).map(async ([path, list]) => {
    const source = await readFile(fileOf(path), 'utf-8');
    // The list sits between the line of each marker, whatever its comment syntax.
    const start = source.indexOf('\n', source.indexOf(REGION)) + 1;
    const end = source.lastIndexOf('\n', source.indexOf(END_REGION)) + 1;
    if (!source.includes(REGION) || end < start) {
      throw new Error(`${path}: the generated markers are missing`);
    }

    const updated = `${source.slice(0, start)}${list}\n${source.slice(end)}`;
    if (updated === source) return null;
    if (mode === '--write') await writeFile(fileOf(path), updated);
    return path;
  }),
);

const stale = results.filter(Boolean);
if (mode === '--check' && stale.length > 0) {
  console.error(
    `✖ out of date with elements.json: ${stale.join(', ')}\n` +
      '  Run `node scripts/generate-element-lists.mjs --write` in packages/ui.',
  );
  process.exit(1);
}
console.log(
  stale.length > 0 ? `Updated ${stale.join(', ')}` : '✓ element lists match elements.json',
);
