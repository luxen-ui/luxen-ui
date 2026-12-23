import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { transformWithOxc } from 'vite';
import { afterEach, describe, expect, it } from 'vite-plus/test';
import luxen from '../vite-plugin.js';

// The plugin bakes `luxen.config.mjs` values into the shipped module by
// rewriting its literal initialisers — there is no runtime config call in a
// consumer's entry point. So these tests run the transform over the **real
// module text**, not a hand-written approximation of it: if an initialiser is
// renamed or reshaped in `src/html/color-scheme.ts`, the pattern stops matching
// and a project's configuration silently reverts to the defaults, with no build
// error to notice. A fixture would keep passing through exactly that.
//
// Both shapes are covered because `isLuxenColorScheme` accepts both: `dist`
// carries `let _apply = false;`, while a project pointing at the source carries
// `let _apply: ColorSchemeApply = false;`.

const SOURCE_PATH = fileURLToPath(new URL('../src/html/color-scheme.ts', import.meta.url));
const SOURCE = readFileSync(SOURCE_PATH, 'utf-8');

/** What `tsc` emits for the same two lines, with the annotations stripped. */
const COMPILED = SOURCE.replace(': ColorSchemeApply = false;', ' = false;');

const DIST_ID = '/node_modules/luxen-ui/dist/color-scheme.js';
const SRC_ID = '/node_modules/luxen-ui/src/html/color-scheme.ts?used';

type TransformFn = (code: string, id: string) => { code: string } | null;

/** Run the plugin's `config` then `transform` hooks, as Vite would. */
async function transformWith(options: Parameters<typeof luxen>[0], code = COMPILED, id = DIST_ID) {
  const plugin = luxen(options);
  const configHook = plugin.config as unknown as (config: object) => Promise<unknown>;
  await configHook.call(plugin, {});
  const transform = plugin.transform as unknown as TransformFn;
  return transform.call(plugin, code, id);
}

describe('The module the plugin rewrites', () => {
  it('still declares the two initialisers the patterns depend on', () => {
    expect(SOURCE).toContain("let _storageKey = 'luxen-color-scheme';");
    expect(SOURCE).toContain('let _apply: ColorSchemeApply = false;');
  });
});

describe('A project configuring the color scheme in luxen.config', () => {
  it('bakes a custom storage key into the shipped store', async () => {
    const result = await transformWith({ colorScheme: { storageKey: 'acme-scheme' } });

    expect(result?.code).toContain('let _storageKey = "acme-scheme";');
    expect(result?.code).not.toContain("'luxen-color-scheme'");
  });

  it('bakes an empty key, so persistence is off without any runtime call', async () => {
    const result = await transformWith({ colorScheme: { storageKey: '' } });

    expect(result?.code).toContain('let _storageKey = "";');
  });

  it('bakes the apply target', async () => {
    const result = await transformWith({ colorScheme: { apply: 'root' } });

    expect(result?.code).toContain('let _apply = "root";');
  });

  it('bakes both halves into the TypeScript source too, annotation and all', async () => {
    const result = await transformWith(
      { colorScheme: { storageKey: 'acme-scheme', apply: 'root' } },
      SOURCE,
      SRC_ID,
    );

    // The annotation has to survive: the file is still type-checked after this.
    expect(result?.code).toContain('let _apply: ColorSchemeApply = "root";');
    expect(result?.code).toContain('let _storageKey = "acme-scheme";');
  });

  it('leaves the module alone when nothing is configured', async () => {
    expect(await transformWith({})).toBeNull();
    expect(await transformWith({ elementPrefix: 'pulse' })).toBeNull();
  });

  it('only rewrites the color-scheme module', async () => {
    const result = await transformWith(
      { colorScheme: { storageKey: 'acme-scheme' } },
      COMPILED,
      '/node_modules/luxen-ui/dist/elements/badge/badge.js',
    );

    expect(result).toBeNull();
  });

  it("bakes the source as Vite's own TypeScript transform hands it over", async () => {
    // A plugin's `transform` runs after Vite's, which drops the annotation and
    // prints `'luxen-color-scheme'` with double quotes.
    const id = '/work/luxen/packages/ui/src/html/color-scheme.ts';
    const { code } = await transformWithOxc(SOURCE, id);
    const result = await transformWith(
      { colorScheme: { storageKey: 'acme-scheme', apply: 'root' } },
      code,
      id,
    );

    expect(result?.code).toContain('let _storageKey = "acme-scheme";');
    expect(result?.code).toContain('let _apply = "root";');
  });

  it('bakes the store from a linked install, whatever its directory is called', async () => {
    const result = await transformWith(
      { colorScheme: { apply: 'root' } },
      COMPILED,
      '/work/design-system/packages/ui/dist/color-scheme.js',
    );

    expect(result?.code).toContain('let _apply = "root";');
  });

  it("leaves another package's dist/color-scheme.js alone, however generic its lines", async () => {
    // `let _apply = false;` alone proves nothing: only Luxen's store also
    // declares its storage key.
    const other = 'let _apply = false;\nexport const apply = () => _apply;\n';
    const result = await transformWith(
      { colorScheme: { apply: 'root' } },
      other,
      '/node_modules/other/dist/color-scheme.js',
    );

    expect(result).toBeNull();
  });
});

describe('A page that loads a store configured in luxen.config', () => {
  const page = globalThis as { document?: unknown; localStorage?: unknown };
  const real = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');

  afterEach(() => {
    delete page.document;
    if (real) Object.defineProperty(globalThis, 'localStorage', real);
    else delete page.localStorage;
  });

  /** Load the baked module as a page would, and return the `color-scheme` of its <html>. */
  async function load(options: Parameters<typeof luxen>[0], stored: string | null) {
    const style: { colorScheme?: string } = {};
    page.document = { documentElement: { style } };
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: { getItem: () => stored },
    });
    await importBaked(options);
    return style.colorScheme;
  }

  async function importBaked(options: Parameters<typeof luxen>[0]) {
    const baked = (await transformWith(options, SOURCE, SRC_ID))?.code ?? SOURCE;
    const { code } = await transformWithOxc(baked, 'color-scheme.ts');
    // The fragment makes each load a new module.
    const url = `data:text/javascript,${encodeURIComponent(code)}#${crypto.randomUUID()}`;
    return import(/* @vite-ignore */ url);
  }

  it('gets the stored choice at once, with nothing to call', async () => {
    expect(await load({ colorScheme: { apply: 'root' } }, 'dark')).toBe('dark');
  });

  it('follows the system when nothing is stored', async () => {
    expect(await load({ colorScheme: { apply: 'root' } }, null)).toBe('light dark');
  });

  it('is left untouched when the project did not ask for it', async () => {
    expect(await load({}, 'dark')).toBeUndefined();
  });

  it('can still be rendered on a server, where there is no document', async () => {
    await expect(importBaked({ colorScheme: { apply: 'root' } })).resolves.toBeDefined();
  });
});
