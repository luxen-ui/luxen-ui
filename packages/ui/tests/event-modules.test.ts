import { readFileSync } from 'node:fs';
import { basename, dirname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { globSync } from 'tinyglobby';
import { parseAst } from 'vite-plus';
import { describe, expect, it } from 'vite-plus/test';

// `luxen-ui/events` re-exports every element event class, and promises that
// importing it loads no element. That holds only while each element's
// `events.ts` stays free of runtime imports (a shared lifecycle class aside)
// and while every class is listed in the barrel — neither of which the build,
// the type check or the component tests would notice breaking.

const HTML = fileURLToPath(new URL('../src/html', import.meta.url));
const BARREL = resolve(HTML, 'events/index.ts');

/** Classes that are a private contract between two elements, not public API. */
const INTERNAL = new Set(['TreeItemSelectionToggleEvent', 'DropdownGroupItemsChangeEvent']);

type Program = ReturnType<typeof parseAst>;

const parse = (file: string): Program => parseAst(readFileSync(file, 'utf-8'), { lang: 'ts' });

const rel = (file: string) => relative(HTML, file);

/** The runtime (non-type) module specifiers a file imports or re-exports. */
function runtimeSources(file: string): string[] {
  const sources: string[] = [];
  for (const node of parse(file).body) {
    if (node.type === 'ImportDeclaration') {
      const typeOnly =
        node.importKind === 'type' ||
        (node.specifiers.length > 0 &&
          node.specifiers.every((s) => s.type === 'ImportSpecifier' && s.importKind === 'type'));
      if (!typeOnly) sources.push(node.source.value);
    } else if (
      (node.type === 'ExportNamedDeclaration' || node.type === 'ExportAllDeclaration') &&
      node.source &&
      node.exportKind !== 'type'
    ) {
      sources.push(node.source.value);
    }
  }
  return sources;
}

/** The names of the classes a file declares as `export class X extends …Event`. */
function eventClasses(file: string): string[] {
  const names: string[] = [];
  for (const node of parse(file).body) {
    const decl = node.type === 'ExportNamedDeclaration' ? node.declaration : null;
    if (
      decl?.type === 'ClassDeclaration' &&
      decl.id &&
      decl.superClass?.type === 'Identifier' &&
      decl.superClass.name.endsWith('Event')
    ) {
      names.push(decl.id.name);
    }
  }
  return names;
}

/** The value names a file re-exports `from` another module. */
function reexportedNames(file: string): string[] {
  const names: string[] = [];
  for (const node of parse(file).body) {
    if (node.type !== 'ExportNamedDeclaration' || !node.source || node.exportKind === 'type')
      continue;
    for (const s of node.specifiers) {
      names.push(s.exported.type === 'Identifier' ? s.exported.name : s.exported.value);
    }
  }
  return names;
}

const lifecycleFiles = globSync('events/*.ts', { cwd: HTML, absolute: true }).filter(
  (file) => file !== BARREL,
);
const elementEventFiles = globSync('elements/*/events.ts', { cwd: HTML, absolute: true });
const elementFiles = globSync('elements/**/*.ts', {
  cwd: HTML,
  absolute: true,
  ignore: ['**/*.d.ts', '**/events.ts'],
});

describe('Element event modules', () => {
  it('finds the event modules (so the checks below cannot pass on nothing)', () => {
    expect(elementEventFiles.length).toBeGreaterThan(10);
    expect(new Set(lifecycleFiles.map((file) => basename(file)))).toEqual(
      new Set(['after-hide.ts', 'after-show.ts', 'hide.ts', 'show.ts']),
    );
  });

  it.each(elementEventFiles.map(rel))(
    '%s imports nothing at runtime but a lifecycle event',
    (file: string) => {
      const abs = resolve(HTML, file);
      const allowed = new Set(lifecycleFiles.map((f) => f.replace(/\.ts$/, '.js')));
      const offending = runtimeSources(abs).filter(
        (source) => !allowed.has(resolve(dirname(abs), source)),
      );
      expect(offending).toEqual([]);
    },
  );

  it('declares every element event class in an events.ts, not in the element module', () => {
    const misplaced = elementFiles.flatMap((file) =>
      eventClasses(file).map((name) => `${rel(file)}: ${name}`),
    );
    expect(misplaced).toEqual([]);
  });

  it('re-exports every public element event class from luxen-ui/events', () => {
    const declared = elementEventFiles.flatMap(eventClasses).filter((name) => !INTERNAL.has(name));
    const lifecycle = new Set(lifecycleFiles.flatMap(eventClasses));
    const barrel = reexportedNames(BARREL).filter((name) => !lifecycle.has(name));
    expect(declared.length).toBeGreaterThan(30);
    expect(barrel.filter((name) => !declared.includes(name))).toEqual([]);
    expect(declared.filter((name) => !barrel.includes(name))).toEqual([]);
  });

  it('keeps the library itself off the barrel, which loads every element event module', () => {
    const users = [...elementFiles, resolve(HTML, 'index.ts')].filter((file) =>
      runtimeSources(file).some(
        (source) => resolve(dirname(file), source) === BARREL.replace(/\.ts$/, '.js'),
      ),
    );
    expect(users.map(rel)).toEqual([]);
  });
});
