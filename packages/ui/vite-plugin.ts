import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import type { Plugin, UserConfig } from 'vite';
import postcssPrefix from './postcss-plugin-prefix.js';

/**
 * Map of element base name → class name as exported by `luxen-ui/<name>/element`.
 *
 * Every custom element the library defines must appear here: an element absent
 * from this map emits no typing at all (`emitTypes` consumers get an untyped
 * `Element`), and an entry naming a class that isn't exported at
 * `<name>/element` emits an import with no file behind it. Neither is
 * observable at runtime, so `scripts/check-metadata.mjs` (check 6) validates
 * both directions against `dist/custom-elements.json` on every build — that is
 * why this map is exported. The same check ties each element back to
 * `ElementBaseName` in `src/html/registry.ts`, so all three stay in step.
 *
 * `toast-item` is deliberately absent: it is registered from `toast/index.ts`
 * and has no `dist/elements/toast-item/` module to import a type from.
 */
export const ELEMENT_CLASSES: Record<string, string> = {
  alert: 'Alert',
  'alert-dialog': 'AlertDialog',
  avatar: 'Avatar',
  badge: 'Badge',
  'button-group': 'ButtonGroup',
  calendar: 'Calendar',
  carousel: 'Carousel',
  'carousel-item': 'CarouselItem',
  'color-scheme-icon': 'ColorSchemeIcon',
  combobox: 'Combobox',
  command: 'Command',
  'command-group': 'CommandGroup',
  'command-item': 'CommandItem',
  'data-table': 'DataTable',
  dialog: 'Dialog',
  divider: 'Divider',
  drawer: 'Drawer',
  dropdown: 'Dropdown',
  'dropdown-group': 'DropdownGroup',
  'dropdown-item': 'DropdownItem',
  'file-input': 'FileInput',
  'form-field': 'FormField',
  icon: 'Icon',
  'input-group': 'InputGroup',
  kbd: 'Kbd',
  'number-input': 'NumberInput',
  'otp-input': 'OtpInput',
  'period-picker': 'PeriodPicker',
  popover: 'Popover',
  'prose-editor': 'ProseEditor',
  'qr-code': 'QrCode',
  rating: 'Rating',
  'segmented-control': 'SegmentedControl',
  select: 'Select',
  skeleton: 'Skeleton',
  slider: 'Slider',
  spinner: 'Spinner',
  'sticky-bar': 'StickyBar',
  stories: 'LuxenStories',
  'stories-viewer': 'LuxenStoriesViewer',
  story: 'LuxenStory',
  'tab-nav': 'TabNav',
  tabs: 'Tabs',
  tag: 'Tag',
  toast: 'Toast',
  tooltip: 'Tooltip',
  tree: 'Tree',
  'tree-item': 'TreeItem',
};

const HEADER_MARKER = '// AUTO-GENERATED — prefix-aware element type map';

export interface EmitTypesOptions {
  /** Where to write the .d.ts (relative to the project root). */
  path: string;
  /**
   * Output flavour:
   * - `'dom'` (default) — augments `HTMLElementTagNameMap`. Right for plain
   *   DOM / vanilla TS and frameworks that read the global tag-name map.
   * - `'vue'` — additionally augments Vue's `GlobalComponents` so custom
   *   elements get strict prop/typo checking inside `.vue` templates. Requires
   *   `vueCompilerOptions.strictTemplates: true` in the consumer's tsconfig.
   */
  target?: 'dom' | 'vue';
  /** Subset of element base names. Defaults to all elements. */
  elements?: readonly string[];
  /**
   * Package specifier used in the generated `import` statements. Default
   * `'luxen-ui'`. Set this when you install the library under an npm alias
   * (e.g. `"pulse-ui": "npm:luxen-ui@^x"`) so the emitted imports resolve.
   */
  packageName?: string;
  /** Overwrite the file even when it exists. Default `false`. */
  force?: boolean;
}

export interface LuxenOptions {
  /** Custom element tag name prefix. Default `'l'`. */
  elementPrefix?: string;
  /** CSS class/token/keyframe prefix. Default `'l'`. */
  cssPrefix?: string;
  /**
   * Emit a project-local `.d.ts` that augments the type system with the
   * configured prefix so templates type-check. Pass a string for the default
   * behaviour (write once, never overwrite, `target: 'dom'`), or an object for
   * finer control. The file is written into the consumer's source tree —
   * commit it and edit freely.
   */
  emitTypes?: string | EmitTypesOptions;
  /**
   * Build-time defaults for the `luxen-ui/color-scheme` store, so a project
   * never has to call `colorScheme.configure()` from its entry point.
   */
  colorScheme?: ColorSchemeOptions;
  /**
   * Build-time defaults for the `luxen-ui/sound` store, so a project never has
   * to call `sound.configure()` from its entry point.
   */
  sound?: SoundOptions;
}

/**
 * Build-time defaults for `luxen-ui/sound`. No field turns sound on: only the
 * visitor's own control does that.
 */
export interface SoundOptions {
  /** `localStorage` key holding the visitor's choice. Default `'luxen-sound'`; `''` keeps it for the visit. */
  storageKey?: string;
  /** Master volume, from 0 to 1, clamped. Default `0.7`. */
  volume?: number;
  /** Element and native lifecycle events make sounds. Default `true`. */
  events?: boolean;
  /** Bare clicks on plain buttons and links make sounds too. Default `false`. */
  clicks?: boolean;
  /**
   * Your own recipes for any of the seven sounds; the others keep the default.
   * Checked when the build starts.
   */
  presets?: Partial<Record<SoundPresetName, readonly SoundLayerOptions[]>>;
}

/**
 * The seven sounds of `luxen-ui/sound`. Declared here rather than imported:
 * this file compiles on its own, without `src/`. `tests/vite-plugin-sound.test.ts`
 * keeps both lists, and both layer shapes, in step.
 */
export type SoundPresetName = 'tap' | 'toggle' | 'select' | 'open' | 'close' | 'notify' | 'error';

/** One voice of a sound recipe — the `SoundLayer` of `luxen-ui/sound`. */
export interface SoundLayerOptions {
  wave: 'sine' | 'square' | 'sawtooth' | 'triangle' | 'noise';
  frequency?: number | { from: number; to: number };
  filter?: { type: BiquadFilterKind; frequency: number; q?: number };
  attack?: number;
  decay: number;
  gain?: number;
  delay?: number;
}

type BiquadFilterKind =
  | 'lowpass'
  | 'highpass'
  | 'bandpass'
  | 'lowshelf'
  | 'highshelf'
  | 'peaking'
  | 'notch'
  | 'allpass';

const SOUND_NAMES: readonly string[] = [
  'tap',
  'toggle',
  'select',
  'open',
  'close',
  'notify',
  'error',
] satisfies readonly SoundPresetName[];
const SOUND_WAVES: readonly string[] = ['sine', 'square', 'sawtooth', 'triangle', 'noise'];
const SOUND_FILTERS: readonly string[] = [
  'lowpass',
  'highpass',
  'bandpass',
  'lowshelf',
  'highshelf',
  'peaking',
  'notch',
  'allpass',
] satisfies readonly BiquadFilterKind[];

/** How long the default sounds last at most, in seconds. Longer is allowed, with a warning. */
const LONGEST_SOUND = 0.3;

/** Build-time defaults for `luxen-ui/color-scheme`. */
export interface ColorSchemeOptions {
  /**
   * `localStorage` key holding the light/dark override. Default
   * `'luxen-color-scheme'`; `''` disables persistence. The before-first-paint
   * snippet in your `<head>` must read the same key — it runs before any module
   * and cannot be rewritten by the build.
   */
  storageKey?: string;
  /** Have the store write `color-scheme` on `<html>` itself. Default `false`. */
  apply?: 'root' | false;
}

/**
 * The first releases with `light-dark()`, which the tokens need anyway. Below
 * them, the minifier of a production build rewrites `light-dark()` into variables
 * resolved where they are declared, so a dark section keeps the light colors, and
 * `:dir(rtl)` into a list of `:lang()`, which a page with only `dir="rtl"` does
 * not match.
 */
const CSS_TARGET = ['chrome123', 'edge123', 'firefox120', 'safari17.5', 'ios17.5'];

/** `cssTarget` follows `target`: a project that sets either has chosen its browsers. */
const choosesBrowsers = (build: UserConfig['build']) =>
  build?.cssTarget !== undefined || build?.target !== undefined;

export default function luxen(options: LuxenOptions = {}): Plugin {
  let elementPrefix = 'l';
  let cssPrefix = 'l';
  let colorSchemeCfg: ColorSchemeOptions = {};
  let soundCfg: SoundOptions = {};
  /** What `bake` rewrites, filled in by `config` once the configuration is resolved. */
  let modules: BakedModule[] = [];

  /**
   * Bakes the configured values into the module `id` points at, by rewriting
   * its literal initialisers — no runtime `setPrefix()` or `configure()` call
   * needed in the consumer's entry point. Both stay exported for what the build
   * cannot know (tests, dynamic switching, a per-user key).
   *
   * Returns `null` when `id` is not one of `modules`, or nothing changes. Both
   * `transform` and the dependency optimizer (see `config`) run it.
   */
  function bake(code: string, id: string): string | null {
    const target = modules.find(({ path }) => path.test(id));
    // A path alone is not enough: plenty of packages ship a `dist/registry.js`.
    // Only Luxen's declares every initialiser, exactly as shipped.
    if (!target?.initialisers.every(([name, literal]) => initialiser(name, literal).test(code))) {
      return null;
    }

    let out = code;
    for (const [name, literal, value] of target.initialisers) {
      if (value !== undefined) out = bakeInitialiser(out, name, literal, value);
    }
    return out === code ? null : out;
  }

  return {
    name: 'luxen',

    // Last, so that a target set by any other plugin counts as the project's.
    config: {
      order: 'post',
      async handler(userConfig) {
        // Plugin options take precedence; missing fields fall back to luxen.config.mjs
        // (same file consumed by `luxen-ui generate-skill`). Keeps prefixes in sync
        // between dev-time builds and skill generation without duplicating config.
        const fileCfg = await loadLuxenConfig();
        elementPrefix = options.elementPrefix ?? fileCfg?.elementPrefix ?? 'l';
        cssPrefix = options.cssPrefix ?? fileCfg?.cssPrefix ?? 'l';
        colorSchemeCfg = { ...fileCfg?.colorScheme, ...options.colorScheme };
        soundCfg = { ...fileCfg?.sound, ...options.sound };
        checkSoundPresets(soundCfg.presets);
        const emitTypes = options.emitTypes ?? fileCfg?.emitTypes;

        if (emitTypes) {
          const cfg: EmitTypesOptions =
            typeof emitTypes === 'string' ? { path: emitTypes } : emitTypes;
          syncTypesFile(elementPrefix, cfg);
        }

        const config: UserConfig = {};

        // Vite merges a top-level target into every environment. When one of them
        // has its own, `configEnvironment` below sets the others.
        const builds = [
          userConfig.build,
          ...Object.values(userConfig.environments ?? {}).map(({ build }) => build),
        ];
        if (!builds.some(choosesBrowsers)) config.build = { cssTarget: CSS_TARGET };

        if (elementPrefix !== 'l' || cssPrefix !== 'l') {
          config.css = {
            postcss: {
              plugins: [postcssPrefix({ elementPrefix, cssPrefix })],
            },
          };
        }

        // Every value the plugin bakes, and the one place a new one is added:
        // `bake`, the optimizer's filter and its cache key all read this list.
        // `undefined` leaves an initialiser as shipped.
        modules = [
          bakedModule('registry', [
            ['_elementPrefix', "'l'", elementPrefix === 'l' ? undefined : elementPrefix],
            ['_cssPrefix', "'l'", cssPrefix === 'l' ? undefined : cssPrefix],
          ]),
          bakedModule('color-scheme', [
            ['_storageKey', "'luxen-color-scheme'", colorSchemeCfg.storageKey],
            ['_apply', 'false', colorSchemeCfg.apply],
          ]),
          // No field turns sound on, by design. `_presets` holds only the
          // project's recipes; the store falls back to the defaults for the rest.
          bakedModule('sound/index', [
            ['_storageKey', "'luxen-sound'", soundCfg.storageKey],
            ['_volume', '0.7', soundCfg.volume],
            ['_events', 'true', soundCfg.events],
            ['_clicks', 'false', soundCfg.clicks],
            [
              '_presets',
              '{}',
              Object.keys(soundCfg.presets ?? {}).length > 0 ? soundCfg.presets : undefined,
            ],
          ]),
        ];

        const baked = modules.flatMap(({ file, initialisers }) =>
          initialisers
            .filter(([, , value]) => value !== undefined)
            .map(([name, , value]) => [file, name, value]),
        );

        // In `vite dev`, a `luxen-ui` installed from npm is pre-bundled into
        // `.vite/deps`, and Vite never runs `transform` over a pre-bundled
        // dependency: without this, dev would serve the defaults while the build
        // bakes the configuration in.
        if (baked.length > 0) {
          config.optimizeDeps = bakeInOptimizer(
            bake,
            modulePath(modules.map(({ file }) => file)),
            usesRolldown(this),
            hashOf(baked),
          );
        }

        return config;
      },
    },

    configEnvironment: {
      order: 'post',
      handler(_name, { build }) {
        return choosesBrowsers(build) ? null : { build: { cssTarget: CSS_TARGET } };
      },
    },

    /**
     * Restarts the dev server when `luxen.config.mjs` (or `.js`) is created,
     * edited or deleted. Vite only watches its own config file, and `config`
     * reads this one once: an edit would otherwise wait for a manual restart.
     * The restart runs `config` again, and new values also rebuild the
     * pre-bundled dependencies (see `bakeInOptimizer`).
     */
    configureServer(server) {
      const paths = luxenConfigPaths();
      server.watcher.add(paths);

      // Worded and handled as Vite does for its own config file.
      const restart = (file: string) => {
        if (!paths.includes(resolve(file))) return;
        server.config.logger.info(
          `${relative(process.cwd(), file)} changed, restarting server...`,
          {
            clear: true,
            timestamp: true,
          },
        );
        server.restart().catch((error: unknown) => {
          server.config.logger.error(String(error));
        });
      };
      server.watcher.on('add', restart);
      server.watcher.on('change', restart);
      server.watcher.on('unlink', restart);
    },

    transform(code, id) {
      const out = bake(code, id);
      return out === null ? null : { code: out, map: null };
    },
  };
}

/** `[name, literal it ships with, value to bake or undefined]`. */
type Initialiser = readonly [name: string, literal: string, value: unknown];

/** A module of the package whose literal initialisers the plugin rewrites. */
interface BakedModule {
  /** Its path inside the package without extension, e.g. `registry`. */
  file: string;
  /** Matches its id: see `modulePath`. */
  path: RegExp;
  initialisers: readonly Initialiser[];
}

function bakedModule(file: string, initialisers: readonly Initialiser[]): BakedModule {
  return { file, path: modulePath([file]), initialisers };
}

/**
 * Matches the ids of `files` by their path inside the package — compiled as
 * `dist/<file>.js`, or as `src/html/<file>.ts` for a project pointing at the
 * source — with or without a Vite query (`?used`, `?import`…).
 *
 * Never by the package's directory name: a linked install (workspace,
 * `npm link`, `file:`) resolves to wherever the package really sits, and an npm
 * alias installs it under another name. Both would go unbaked.
 *
 * Also the dependency optimizer's filter, so it stays valid for esbuild's Go
 * regular expressions: no lookaround, no backreference.
 */
function modulePath(files: readonly string[]): RegExp {
  const names = files.map((file) => file.split('/').map(escapeRegExp).join('[\\\\/]')).join('|');
  return new RegExp(
    `[\\\\/](?:dist[\\\\/](?:${names})\\.js|src[\\\\/]html[\\\\/](?:${names})\\.ts)(?:\\?.*)?$`,
  );
}

/**
 * Dependency-optimizer options that run `bake` over the modules `filter`
 * matches while Vite pre-bundles them: through Rolldown on Vite 8+, through
 * esbuild on Vite 5–7.
 *
 * `key` goes into the optimizer plugin's name on purpose. Vite keys its
 * `.vite/deps` cache on the names of the optimizer plugins, not on what they
 * do: with a fixed name, a project that edits `luxen.config.mjs` and restarts
 * would keep being served the previously baked values until it cleared the
 * cache by hand.
 */
function bakeInOptimizer(
  bake: (code: string, id: string) => string | null,
  filter: RegExp,
  rolldown: boolean,
  key: string,
): UserConfig['optimizeDeps'] {
  const name = `luxen:bake-deps-${key}`;

  if (rolldown) {
    return {
      rolldownOptions: {
        plugins: [
          {
            name,
            transform: {
              filter: { id: filter },
              handler(code, id) {
                const out = bake(code, id);
                return out === null ? null : { code: out, map: null };
              },
            },
          },
        ],
      },
    };
  }

  // Vite 8 still reads `esbuildOptions.plugins`, but warns that it is
  // deprecated: only older majors get here.
  return {
    esbuildOptions: {
      plugins: [
        {
          name,
          setup(build) {
            // Files on disk only: a virtual module has no path to read.
            build.onLoad({ filter, namespace: 'file' }, async ({ path }) => {
              const out = bake(await readFile(path, 'utf8'), path);
              if (out === null) return undefined;
              return { contents: out, loader: path.endsWith('.ts') ? 'ts' : 'js' };
            });
          },
        },
      ],
    },
  };
}

/**
 * Whether the running Vite pre-bundles with Rolldown (Vite 8+, and the
 * `rolldown-vite` package) rather than esbuild. Vite 8 says so in the `config`
 * hook's `this.meta`; Vite 7's `meta` has no `rolldownVersion`, and Vite 5 and
 * 6 call the hook with no `this` at all.
 */
function usesRolldown(context: unknown): boolean {
  const meta = (context as { meta?: { rolldownVersion?: unknown } } | undefined)?.meta;
  return typeof meta?.rolldownVersion === 'string';
}

function hashOf(value: unknown): string {
  return createHash('sha256').update(JSON.stringify(value)).digest('hex').slice(0, 8);
}

/**
 * Matches `<name>[: Type] = <literal>;`, with a string literal in either quote.
 *
 * Both are shapes the plugin really receives. The module resolves to the
 * compiled `let _apply = false;` in `dist`, but a project pointing at the
 * TypeScript source — which `modulePath` accepts — hands over two more: the raw
 * `let _apply: ColorSchemeApply = false;` in the dependency optimizer, and in
 * `transform`, what Vite's own TypeScript transform printed first, annotations
 * gone, `'l'` turned into `"l"` and `0.7` into `.7`. A pattern that missed
 * either would drop the project's configuration there, silently and with no
 * build error.
 */
function initialiser(name: string, literal: string, flags = ''): RegExp {
  return new RegExp(
    `\\b${escapeRegExp(name)}(\\s*:\\s*[\\w.<>|'" ]+?)? = ${literalPattern(literal)};`,
    flags,
  );
}

/**
 * `literal`, or the same value as Vite's TypeScript transform may print it: a
 * single-quoted string in either quote, a fraction with or without its `0`.
 */
function literalPattern(literal: string): string {
  const text = /^'([^'"\\]*)'$/.exec(literal)?.[1];
  if (text !== undefined) return `(?:'${escapeRegExp(text)}'|"${escapeRegExp(text)}")`;
  if (/^0\.\d+$/.test(literal)) return `0?${escapeRegExp(literal.slice(1))}`;
  return escapeRegExp(literal);
}

/**
 * Rewrite every `<name>[: Type] = <literal>;` to hold `value`, written as a
 * JSON literal and through a replacer function, so no character in `value` can
 * end the string early or read as a `$&`-style replacement pattern.
 */
function bakeInitialiser(code: string, name: string, literal: string, value: unknown): string {
  return code.replace(
    initialiser(name, literal, 'g'),
    (_match, annotation: string | undefined) =>
      `${name}${annotation ?? ''} = ${JSON.stringify(value)};`,
  );
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Check a project's sound recipes when the build starts, where a mistake can be
 * named, rather than in the visitor's browser, where it only plays wrong or not
 * at all. `sound.configure({ presets })` at runtime is not checked.
 */
function checkSoundPresets(presets: unknown): void {
  if (presets === undefined) return;
  if (!isRecord(presets)) {
    throw soundError('`sound.presets` must be an object of recipes keyed by sound name.');
  }

  for (const [name, recipe] of Object.entries(presets)) {
    const at = `sound.presets.${name}`;
    if (!SOUND_NAMES.includes(name)) {
      throw soundError(
        `\`${at}\`: there is no sound by that name. Use one of ${SOUND_NAMES.join(', ')}.`,
      );
    }
    if (!Array.isArray(recipe) || recipe.length === 0) {
      throw soundError(`\`${at}\` must be a non-empty array of layers.`);
    }

    let length = 0;
    for (const [index, layer] of (recipe as unknown[]).entries()) {
      length = Math.max(length, checkSoundLayer(layer, `${at}[${index}]`));
    }
    if (length > LONGEST_SOUND) {
      console.warn(
        `[luxen] \`${at}\` lasts ${Math.round(length * 1000)} ms. The default sounds end within ` +
          `${LONGEST_SOUND * 1000} ms; a longer one competes with the next interaction.`,
      );
    }
  }
}

/** Check one layer and return when it falls silent, in seconds. */
function checkSoundLayer(layer: unknown, at: string): number {
  if (!isRecord(layer)) throw soundError(`\`${at}\` must be a layer object.`);

  const { wave, frequency, filter, attack, decay, gain, delay } = layer;
  if (typeof wave !== 'string' || !SOUND_WAVES.includes(wave)) {
    throw soundError(`\`${at}.wave\` must be one of ${SOUND_WAVES.join(', ')}.`);
  }
  if (!isPositive(decay)) throw soundError(`\`${at}.decay\` must be a number of seconds above 0.`);

  if (wave !== 'noise') {
    const glide = isRecord(frequency) && isPositive(frequency.from) && isPositive(frequency.to);
    if (!isPositive(frequency) && !glide) {
      throw soundError(`\`${at}.frequency\` must be a number of Hz above 0, or { from, to }.`);
    }
  }

  if (filter !== undefined) {
    if (
      !isRecord(filter) ||
      typeof filter.type !== 'string' ||
      !SOUND_FILTERS.includes(filter.type)
    ) {
      throw soundError(`\`${at}.filter.type\` must be one of ${SOUND_FILTERS.join(', ')}.`);
    }
    if (!isPositive(filter.frequency)) {
      throw soundError(`\`${at}.filter.frequency\` must be a number of Hz above 0.`);
    }
    if (filter.q !== undefined && !isFiniteNumber(filter.q)) {
      throw soundError(`\`${at}.filter.q\` must be a number.`);
    }
  }

  for (const [field, value] of [
    ['attack', attack],
    ['delay', delay],
  ] as const) {
    if (value !== undefined && !(isFiniteNumber(value) && value >= 0)) {
      throw soundError(`\`${at}.${field}\` must be a number of seconds, 0 or more.`);
    }
  }
  if (gain !== undefined && !(isFiniteNumber(gain) && gain >= 0 && gain <= 1)) {
    throw soundError(`\`${at}.gain\` must be a number from 0 to 1.`);
  }

  return ((delay as number | undefined) ?? 0) + ((attack as number | undefined) ?? 0) + decay;
}

function soundError(message: string): Error {
  return new Error(`[luxen] ${message}`);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function isPositive(value: unknown): value is number {
  return isFiniteNumber(value) && value > 0;
}

/** Where `luxen.config` may sit, in the order `loadLuxenConfig` tries them. */
function luxenConfigPaths(): string[] {
  return ['luxen.config.mjs', 'luxen.config.js'].map((file) => resolve(process.cwd(), file));
}

/**
 * Loads `luxen.config.mjs` (or `.js`) from the current working directory, if
 * present. Returns the partial config or `null` if no file is found.
 *
 * This is the same file consumed by `luxen-ui generate-skill` — keeping a
 * single source of truth for prefixes avoids drift between dev-time CSS/JS
 * rebranding and skill generation.
 */
async function loadLuxenConfig(): Promise<Partial<LuxenOptions> | null> {
  for (const p of luxenConfigPaths()) {
    if (existsSync(p)) {
      try {
        // A dev server restarted after an edit (see `configureServer`) loads
        // the file again in the same Node process, which caches a module by
        // its URL, and a CommonJS one by its path too: without clearing both,
        // every restart would read the file as it was first loaded.
        delete createRequire(p).cache[p];
        const version = hashOf(readFileSync(p, 'utf8'));
        // eslint-disable-next-line no-await-in-loop -- early-return on first match
        const mod = await import(`${pathToFileURL(p).href}?v=${version}`);
        return (mod.default ?? mod) as Partial<LuxenOptions>;
      } catch (err) {
        console.warn(`[luxen] failed to load ${p}:`, (err as Error).message);
        return null;
      }
    }
  }
  return null;
}

function syncTypesFile(prefix: string, cfg: EmitTypesOptions): void {
  const target = resolve(process.cwd(), cfg.path);
  const names = cfg.elements ?? Object.keys(ELEMENT_CLASSES);
  // Own-property lookup, not `in`: a hand-written `elements` subset is consumer
  // input, and `'toString' in ELEMENT_CLASSES` is true — the prototype chain
  // would smuggle `Object`'s own members into the emitted file. (`Object.hasOwn`
  // would read better but is ES2022; this file compiles against `lib: ES2020`.)
  const isElement = (n: string): boolean =>
    Object.prototype.hasOwnProperty.call(ELEMENT_CLASSES, n);

  const unknown = names.filter((n) => !isElement(n));
  if (unknown.length > 0) {
    console.warn(`[luxen] emitTypes: unknown element(s) ignored — ${unknown.join(', ')}`);
  }

  const known = names.filter(isElement);
  const pkg = cfg.packageName || 'luxen-ui';
  const content =
    cfg.target === 'vue'
      ? renderVueTypesFile(prefix, known, pkg)
      : renderTypesFile(prefix, known, pkg);

  if (existsSync(target)) {
    if (cfg.force) {
      writeFileSync(target, content, 'utf8');
      console.log(`[luxen] rewrote ${cfg.path} (force: true)`);
      return;
    }
    // Drift check: only flag files we previously wrote (signed with the marker).
    const current = readFileSync(target, 'utf8');
    if (current.includes(HEADER_MARKER) && !current.includes(`'${prefix}-`)) {
      console.warn(
        `[luxen] ${cfg.path} was generated for a different prefix than '${prefix}-*' — pass emitTypes: { path, force: true } to regenerate.`,
      );
    }
    return;
  }

  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, content, 'utf8');
  console.log(`[luxen] wrote ${cfg.path} — commit this file.`);
}

function renderTypesFile(prefix: string, names: readonly string[], pkg: string): string {
  const sorted = [...names];
  sorted.sort();
  const imports = sorted
    .map((n) => `import type { ${ELEMENT_CLASSES[n]} } from '${pkg}/${n}/element';`)
    .join('\n');
  const entries = sorted.map((n) => `    '${prefix}-${n}': ${ELEMENT_CLASSES[n]};`).join('\n');
  const reexports = sorted.map((n) => ELEMENT_CLASSES[n]).join(', ');

  return `${HEADER_MARKER}
// Generated by '${pkg}/vite-plugin' (emitTypes). You own this file — edit,
// drop elements you don't use, or regenerate by deleting it and re-running
// the dev/build command.

${imports}

declare global {
  interface HTMLElementTagNameMap {
${entries}
  }
}

export type { ${reexports} };
`;
}

function renderVueTypesFile(prefix: string, names: readonly string[], pkg: string): string {
  const sorted = [...names];
  sorted.sort();
  const imports = sorted
    .map((n) => `import type { ${ELEMENT_CLASSES[n]} } from '${pkg}/${n}/element';`)
    .join('\n');
  const domEntries = sorted.map((n) => `    '${prefix}-${n}': ${ELEMENT_CLASSES[n]};`).join('\n');
  const vueEntries = sorted
    .map((n) => `    '${prefix}-${n}': DefineComponent<ElementProps<${ELEMENT_CLASSES[n]}>>;`)
    .join('\n');
  const reexports = sorted.map((n) => ELEMENT_CLASSES[n]).join(', ');

  return `${HEADER_MARKER} (vue)
// Generated by '${pkg}/vite-plugin' (emitTypes, target: 'vue'). You own this
// file — edit, drop elements you don't use, or regenerate by deleting it.
//
// Requires \`vueCompilerOptions.strictTemplates: true\` in your tsconfig for
// unknown-attribute / bad-value detection inside templates.

import type { DefineComponent } from 'vue';
import type { LuxenElement } from '${pkg}/luxen-element';
${imports}

// Keep only each element's OWN settable data props: subtract everything
// inherited from LuxenElement / Lit / HTMLElement, drop methods, and drop
// read-only members — get-only accessors (\`validity\`, \`willValidate\`) and
// \`readonly\` fields (\`_internals\`) are element state a template cannot set,
// and several elements inherit a stack of them from the form-associated base.
// Any \`on*\` listener stays allowed. Autocomplete lands on the real props while
// unknown attributes and bad values still error.
type Writable<T, K extends keyof T> = (<G>() => G extends { [P in K]: T[K] } ? 1 : 2) extends
  <G>() => G extends { -readonly [P in K]: T[K] } ? 1 : 2
  ? K
  : never;
type OwnKeys<T> = {
  [K in keyof T]-?: K extends keyof LuxenElement
    ? never
    : T[K] extends (...args: never[]) => unknown
      ? never
      : Writable<T, K>;
}[keyof T];
type ElementProps<T> = Partial<Pick<T, OwnKeys<T>>> &
  Record<\`on\${string}\`, ((event: Event) => void) | undefined>;

declare global {
  interface HTMLElementTagNameMap {
${domEntries}
  }
}

declare module 'vue' {
  // Native elements feed web components via \`slot=""\` and carry \`data-*\`
  // hooks; keep them valid under strictTemplates.
  interface HTMLAttributes {
    slot?: string;
    [key: \`data-\${string}\`]: unknown;
  }

  interface GlobalComponents {
${vueEntries}
  }
}

export type { ${reexports} };
`;
}
