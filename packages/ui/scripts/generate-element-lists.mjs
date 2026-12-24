/*
 * generate-element-lists.mjs — write the lists of elements the source needs
 * from elements.json. Between `#region generated` markers:
 *
 *   - src/registry.ts → `ElementBaseName`, the names `define()` and `tagName()` accept
 *   - vite-plugin.ts  → `ELEMENT_CLASSES`, the class `emitTypes` imports for each element
 *   - the docs theme  → the script (index.js) and the styles (tailwind.css) of every element
 *
 * As whole files, since the installation pages show them to the reader as is:
 *
 *   - overview/installation/_snippets/imports.ts and imports.css
 *
 * Generated in place rather than read at runtime: a type needs its names
 * written out, the Vite plugin compiles on its own, without `src/`, and
 * Tailwind reads its `@import`s from disk.
 *
 * Modes:
 *   node scripts/generate-element-lists.mjs --write   update the files in place
 *   node scripts/generate-element-lists.mjs --check   exit 1 if a file is stale
 */
import { existsSync, readFileSync } from 'node:fs';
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

// The installation snippets: every import commented out, for the reader to pick
// from, except the two elements the page uses in its example.
const ACTIVE = new Set(['badge', 'button']);
// What the line alone does not say.
const SCRIPT_NOTES = {
  'deferred-links': 'native <a>',
  'input-group': 'its CSS is luxen-ui/css/input',
};
const STYLE_NOTES = {
  avatar: 'for .l-avatar-group',
  select: 'native <select>',
  slider: 'placeholder until the JS loads',
};
// Their styles are for the native element: the custom one needs only its script.
const NATIVE_STYLES = new Set(['select']);

const byName = elements.toSorted((a, b) => (a.name < b.name ? -1 : 1));
const hasStyles = ({ name, appearances }) => Boolean(appearances) || has(name, `${name}.css`);
const isNative = ({ name, kind }) => kind === 'native' || NATIVE_STYLES.has(name);

/** True for `command-item`, which `command` imports: the reader needs one line, not two. */
const isLoadedByParent = ({ name, subItemOf }) =>
  has(subItemOf, `${subItemOf}.ts`) &&
  readFileSync(fileOf(`src/elements/${subItemOf}/${subItemOf}.ts`), 'utf-8').includes(
    `import '../${name}/index.js'`,
  );

const heading = (label, width) => `── ${label} ${'─'.repeat(width - label.length)}`;

const scriptLines = (keep) =>
  byName
    .filter(
      (element) => has(element.name, 'index.ts') && !isLoadedByParent(element) && keep(element),
    )
    .map(({ name }) => {
      const note = SCRIPT_NOTES[name] ? ` // ${SCRIPT_NOTES[name]}` : '';
      return `${ACTIVE.has(name) ? '' : '// '}import 'luxen-ui/${name}';${note}`;
    });

const styleLines = (keep) =>
  byName
    .filter((element) => hasStyles(element) && keep(element))
    .map(({ name, appearances = [] }) => {
      const [first, ...others] = appearances;
      const rule = `@import 'luxen-ui/css/${first ? `${name}/${first}` : name}';`;
      const note = others.length
        ? `or ${others.map((appearance) => `/${appearance}`).join(', ')}`
        : STYLE_NOTES[name];
      return `${ACTIVE.has(name) ? rule : `/* ${rule} */`}${note ? ` /* ${note} */` : ''}`;
    });

// Drawn by the stylesheet of another element.
const STYLED_BY_PARENT = new Set(['input-group']);

const needsBoth = (element) =>
  (hasStyles(element) && !isNative(element)) || STYLED_BY_PARENT.has(element.name);

const importsTs = [
  `// ${heading('Optional · custom elements, add their CSS too', 57)}`,
  ...scriptLines(needsBoth),
  '',
  `// ${heading('Optional · custom elements, JS only', 57)}`,
  ...scriptLines((element) => !needsBoth(element)),
  '',
].join('\n');

const importsCss = [
  `/* ${heading('Required', 54)} */`,
  "@import 'luxen-ui/css/preset';",
  '',
  `/* ${heading('Optional · native elements, CSS only', 54)} */`,
  ...styleLines(isNative),
  '',
  `/* ${heading('Optional · custom elements, add their JS too', 54)} */`,
  ...styleLines((element) => !isNative(element)),
  '',
].join('\n');

const SNIPPETS = '../docs/overview/installation/_snippets';
const FILES = { [`${SNIPPETS}/imports.ts`]: importsTs, [`${SNIPPETS}/imports.css`]: importsCss };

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

/** `source` with the lines between its two markers, whatever their comment syntax, replaced. */
function withList(path, source, list) {
  const start = source.indexOf('\n', source.indexOf(REGION)) + 1;
  const end = source.lastIndexOf('\n', source.indexOf(END_REGION)) + 1;
  if (!source.includes(REGION) || end < start) {
    throw new Error(`${path}: the generated markers are missing`);
  }
  return `${source.slice(0, start)}${list}\n${source.slice(end)}`;
}

const results = await Promise.all(
  Object.entries({ ...LISTS, ...FILES }).map(async ([path, content]) => {
    const source = await readFile(fileOf(path), 'utf-8');
    const updated = path in FILES ? content : withList(path, source, content);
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
