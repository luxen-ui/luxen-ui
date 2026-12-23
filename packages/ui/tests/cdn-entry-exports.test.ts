import { existsSync, readFileSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseAst } from 'vite-plus';
import { describe, expect, it } from 'vite-plus/test';
import cdnConfig from '../vite.config.js';

// The CDN build (`vite.config.ts`, written to `cdn/` by `pnpm build`) turns
// every runtime file of `src/html` (its `input`) into a module of its own, so
// a page can import any of them by URL. Vite builds it as an app, and an app
// build drops the exports of an entry that no other module imports:
// `cdn/elements/toast/index.js` still registered `<l-toast>` but no longer
// exported `toast`, so
// `import { toast } from '…/cdn/elements/toast/index.js'` failed to load.
// The build passes and the e2e specs only check that elements register, so
// nothing else notices.
//
// These tests compare, for every entry of that build, the names its source
// exports (types left out) with the names the built module exports. They are
// skipped when the modules have not been built (`cdn/` can hold only the
// standalone bundle); CI builds before it tests.

const CDN = fileURLToPath(new URL('../cdn', import.meta.url));
const BUILT = existsSync(resolve(CDN, 'index.js'));

// `{ 'elements/toast/index': '/…/src/html/elements/toast/index.ts', … }`
const input = cdnConfig.build?.rolldownOptions?.input;
if (!input || typeof input !== 'object' || Array.isArray(input)) {
  throw new Error('vite.config.ts: expected `build.rolldownOptions.input` to map names to files');
}

type Program = ReturnType<typeof parseAst>;
type ModuleExportName = { type: 'Identifier'; name: string } | { type: 'Literal'; value: unknown };

const nameOf = (node: ModuleExportName) =>
  node.type === 'Identifier' ? node.name : String(node.value);

/**
 * The runtime names a module exports, following its relative `export *`.
 * `resolveFrom` maps a relative specifier to the file it loads; `seen` stops
 * an `export *` cycle from recursing forever.
 */
function exportedNames(
  file: string,
  resolveFrom: (from: string, specifier: string) => string,
  seen = new Set<string>(),
) {
  const names = new Set<string>();
  if (seen.has(file)) return names;
  seen.add(file);

  const program: Program = parseAst(readFileSync(file, 'utf-8'), {
    lang: file.endsWith('.ts') ? 'ts' : 'js',
  });

  for (const node of program.body) {
    if (node.type === 'ExportDefaultDeclaration') {
      names.add('default');
    } else if (node.type === 'ExportAllDeclaration') {
      if (node.exportKind === 'type') continue;
      if (node.exported) {
        names.add(nameOf(node.exported));
        continue;
      }
      const specifier = node.source.value;
      if (!specifier.startsWith('.')) {
        throw new Error(`${file}: cannot list the names of \`export * from '${specifier}'\``);
      }
      // `export *` never re-exports a default.
      for (const name of exportedNames(resolveFrom(file, specifier), resolveFrom, seen)) {
        if (name !== 'default') names.add(name);
      }
    } else if (node.type === 'ExportNamedDeclaration') {
      // `export type`, `export interface`, `export declare …`
      if (node.exportKind === 'type') continue;
      for (const specifier of node.specifiers) {
        if (specifier.exportKind !== 'type') names.add(nameOf(specifier.exported));
      }
      const declaration = node.declaration;
      if (declaration?.type === 'VariableDeclaration') {
        for (const { id } of declaration.declarations) {
          if (id.type !== 'Identifier') throw new Error(`${file}: destructured export`);
          names.add(id.name);
        }
      } else if (declaration && 'id' in declaration && declaration.id?.type === 'Identifier') {
        // function, class, enum
        names.add(declaration.id.name);
      }
    }
  }

  return names;
}

// Sources import each other as `./x.js`.
const resolveSource = (from: string, specifier: string) =>
  resolve(dirname(from), specifier).replace(/\.js$/, '.ts');
const resolveBuilt = (from: string, specifier: string) => resolve(dirname(from), specifier);

const sourceNames = (entry: string) => exportedNames(input[entry], resolveSource);
const builtNames = (entry: string) => {
  const file = resolve(CDN, `${entry}.js`);
  if (!existsSync(file)) {
    throw new Error(`cdn/${entry}.js is missing: cdn/ is older than src/html, rebuild luxen-ui`);
  }
  return exportedNames(file, resolveBuilt);
};

describe.skipIf(!BUILT)('A CDN module exports what its source exports', () => {
  it.each(Object.keys(input))('%s', (entry: string) => {
    const built = builtNames(entry);
    expect([...sourceNames(entry)].filter((name) => !built.has(name))).toEqual([]);
  });

  // The names a page actually imports. Also proves the comparison above sees
  // value exports at all, so it cannot pass by reading none on either side.
  it.each([
    ['color-scheme', 'colorScheme'],
    ['events/index', 'ShowEvent'],
    ['elements/toast/index', 'toast'],
    ['elements/dialog/index', 'Dialog'],
  ])('%s exports %s', (entry: string, name: string) => {
    expect(sourceNames(entry)).toContain(name);
    expect(builtNames(entry)).toContain(name);
  });
});

const builtFile = (entry: string) => resolve(CDN, `${entry}.js`);

/** Every file `file` loads, itself included, through its static imports. */
function loadedFiles(file: string, seen = new Set<string>()) {
  if (seen.has(file)) return seen;
  seen.add(file);
  const program: Program = parseAst(readFileSync(file, 'utf-8'), { lang: 'js' });
  for (const node of program.body) {
    if (!('source' in node) || !node.source) continue;
    const specifier = node.source.value;
    if (specifier.startsWith('.')) loadedFiles(resolveBuilt(file, specifier), seen);
  }
  return seen;
}

/** The elements a source registers for itself: `import '../icon/index.js'`. */
const registeredBy = (entry: string) =>
  [...readFileSync(input[entry], 'utf-8').matchAll(/^import '\.\.\/([\w-]+)\/index\.js';/gm)].map(
    ([, name]) => name,
  );

// An element that renders another one imports its `index.js` for the
// registration alone. The build drops such an import unless `sideEffects` in
// package.json names the file it reads, the `.ts` source, and nothing fails:
// `<l-icon>` just stays an empty tag.
describe.skipIf(!BUILT)('A CDN module registers the elements it renders', () => {
  const entries = Object.keys(input).filter((entry) => registeredBy(entry).length > 0);

  it.each(entries)('%s', (entry: string) => {
    const loaded = loadedFiles(builtFile(entry));
    const missing = registeredBy(entry).filter(
      (name) => !loaded.has(resolve(CDN, `elements/${name}/index.js`)),
    );
    expect(missing).toEqual([]);
  });

  it('covers the alert and its icon', () => {
    expect(registeredBy('elements/alert/alert')).toContain('icon');
  });
});

// The minifier rewrites what the build target (`cssTarget`) may lack:
// `.icon:dir(rtl)` becomes a list of `:lang()`, `light-dark()` a pair of
// `--lightningcss-*` variables. Neither works in a shadow root of ours.
describe.skipIf(!BUILT)('A CDN module keeps the CSS its source wrote', () => {
  it('has no :dir() or light-dark() rewritten for older browsers', () => {
    const files = new Set(
      Object.keys(input).flatMap((entry) => [...loadedFiles(builtFile(entry))]),
    );
    const rewritten = [...files].filter((file) =>
      /:lang\(ae\)|--lightningcss-/.test(readFileSync(file, 'utf-8')),
    );
    expect(rewritten.map((file) => relative(CDN, file))).toEqual([]);
  });

  it('covers a stylesheet that has them', () => {
    const files = [...loadedFiles(builtFile('elements/rating/index'))];
    expect(files.some((file) => readFileSync(file, 'utf-8').includes('.icon:dir(rtl)'))).toBe(true);
  });
});
