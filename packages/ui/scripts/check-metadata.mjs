/*
 * check-metadata.mjs — CI guard for the generated element metadata.
 *
 * Runs after normalize-metadata.mjs. Fails the build (exit 1) when the metadata
 * the docs and the generated AI skill rely on is incomplete or mis-referenced.
 * Catches the regressions that bit us during the metadata migration:
 *
 *   1. An `inSkill` element with no `summary`.
 *   2. A public CSS custom property with no description.
 *   3. A native `inSkill` element with no `<name>.meta.ts` sidecar.
 *   4. An `@attribute` tag that repeats a reactive property of the element.
 *   5. An element the Vite plugin's `emitTypes` cannot type: missing from
 *      elements.json, or named there after a class the manifest doesn't declare.
 *   6. A public CSS custom property whose name leaves the shared vocabulary
 *      (.claude/rules/css-custom-properties.md).
 *
 * What the docs pages show of this metadata is checked by
 * packages/docs/scripts/check-api-reference.mjs.
 *
 * Usage: node scripts/check-metadata.mjs   (exit 0 = pass, 1 = problems)
 */
import { readFile, access } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
// Type-stripped by Node, which needs >= 24 for that to be on by default — the
// repo's root package.json pins `engines.node` to `>=24.x` and CI runs 24. The
// plugin ships as TypeScript source and `tsconfig.tooling.json` is `noEmit`, so
// there is no compiled copy to read; importing the source also keeps
// `pnpm run metadata` working on a tree that never ran the tooling build.
import { ELEMENT_CLASSES } from '../vite-plugin.ts';

const HERE = dirname(fileURLToPath(import.meta.url));
const PKG_ROOT = resolve(HERE, '..');
const META_PATH = resolve(PKG_ROOT, 'dist/metadata/index.json');
const MANIFEST_PATH = resolve(PKG_ROOT, 'dist/custom-elements.json');
const REGISTRY_PATH = resolve(PKG_ROOT, 'elements.json');
const ELEMENTS_SRC = resolve(PKG_ROOT, 'src/elements');

// The words of the vocabulary that kept coming back under another name. The rule
// file has the whole vocabulary: this only stops what a pattern can tell.
const NAME_RULES = [
  [/(^--|-)bg(-|$)/, 'write `background-color` in full, not `bg`'],
  [/(^--|-)background(?!-color)(-|$)/, 'write `background-color`, not `background`'],
  [/(?<!border)-radius(-|$)/, 'write `border-radius`, not `radius`'],
  [/(^--|-)spacing(-|$)/, "`--spacing` is Tailwind's scale: `gap` inside, `margin` around"],
  [/(^--|-)(accent|backdrop)$/, 'say what the value is: add `-color`'],
  [/(^--|-)chevron(-|$)/, 'name the role, not the shape: `caret`'],
  [
    /^--(selected|hover|active|inactive|disabled|dragover)-/,
    'put the state last: `--background-color-hover`',
  ],
];

async function exists(p) {
  try {
    await access(p);
    return true;
  } catch {
    return false;
  }
}

async function main() {
  const meta = JSON.parse(await readFile(META_PATH, 'utf-8'));
  const manifest = JSON.parse(await readFile(MANIFEST_PATH, 'utf-8'));
  const registry = JSON.parse(await readFile(REGISTRY_PATH, 'utf-8'));
  const regByName = new Map(registry.elements.map((e) => [e.name, e]));

  const errors = [];
  const warnings = [];

  // Pre-resolve all filesystem lookups concurrently so the validation loops
  // below stay synchronous (no await-in-loop).
  const nativeInSkill = meta.elements.filter(
    (el) => el.type === 'native' && regByName.get(el.name)?.inSkill,
  );
  const sidecarPresent = new Map(
    await Promise.all(
      nativeInSkill.map(async (el) => [
        el.name,
        await exists(join(ELEMENTS_SRC, el.name, `${el.name}.meta.ts`)),
      ]),
    ),
  );

  // 1–3: per-element invariants.
  for (const el of meta.elements) {
    const reg = regByName.get(el.name) ?? {};
    if (reg.inSkill && !el.summary) {
      errors.push(`${el.name}: inSkill element has no @summary`);
    }
    for (const p of el.cssProperties) {
      if (!p.description)
        warnings.push(`${el.name}: CSS custom property ${p.name} has no description`);
      // 6: tokens (`--l-*`) follow the rules of the design-tokens package.
      if (p.name.startsWith('--l-')) continue;
      for (const [pattern, advice] of NAME_RULES) {
        if (pattern.test(p.name))
          errors.push(`${el.name}: CSS custom property ${p.name}: ${advice}`);
      }
    }
    // A default stated only in prose ("Default is md.", "`neutral` (default)",
    // "Defaults to horizontal.") never reaches the API table: write it as
    // "Default `md`." so normalize-metadata extracts it. Prose that repeats an
    // extracted default (an initializer) is fine.
    const PROSE_DEFAULT = /\bdefault is\b|\(default\)|\bdefaults? to [\w-]+\.?$/i;
    const noDefault = (d) => d == null || d === "''" || d === 'undefined';
    for (const [kind, list] of [
      ['property', el.properties],
      ['attribute', el.attributes],
    ]) {
      for (const p of list) {
        if (noDefault(p.default) && PROSE_DEFAULT.test(p.description ?? ''))
          errors.push(
            `${el.name}: ${kind} ${p.attribute ?? p.name} states its default in prose; write "Default \`value\`."`,
          );
      }
    }
    if (el.type === 'native' && reg.inSkill && !sidecarPresent.get(el.name)) {
      errors.push(`${el.name}: native inSkill element is missing its ${el.name}.meta.ts sidecar`);
    }
  }

  // 4: `@attribute` is for attributes with no property behind them. One that
  // repeats a reactive property shows the same row twice in the reference.
  for (const el of meta.elements) {
    const props = new Set(el.properties.map((p) => p.attribute ?? p.name));
    for (const a of el.attributes) {
      if (props.has(a.name)) {
        errors.push(
          `${el.name}: @attribute ${a.name} repeats a reactive property — document it on the property instead`,
        );
      }
    }
  }

  // 5: the Vite plugin can type every element it defines.
  //
  // `emitTypes` writes `import type { <class> } from '<pkg>/<name>/element'`
  // for each ELEMENT_CLASSES entry, into a file the consumer commits. Both
  // failure modes are silent — a missing key emits nothing (the plugin's own
  // "unknown element" warning cannot fire on the default path, since the name
  // list *is* the key list), and a wrong class name emits an unresolvable
  // import that only surfaces without `skipLibCheck`. The manifest is the
  // source of truth: it carries the module path and the exported class.
  //
  // The name comes from the module path, never from the tag: `<name>/element`
  // resolves to `dist/elements/<name>/<name>.d.ts`, so the directory IS the
  // importable name, and reading it here keeps the check free of any
  // assumption about the `l-` prefix the manifest happens to be built with.
  // `ELEMENT_CLASSES` itself is generated (scripts/generate-element-lists.mjs).
  const CANONICAL_MODULE = /^src\/elements\/([^/]+)\/([^/]+)\.ts$/;
  const declared = new Map();
  const misplaced = new Map();
  for (const mod of manifest.modules) {
    const [, dir, base] = CANONICAL_MODULE.exec(mod.path) ?? [];
    for (const decl of mod.declarations ?? []) {
      if (!decl.customElement || !decl.tagName) continue;
      // A class outside `<name>/<name>.ts` has no `<name>/element` module to
      // import from — the shape of the `toast-item` bug this check exists for.
      if (dir && dir === base) declared.set(dir, decl.name);
      else misplaced.set(decl.tagName, { className: decl.name, path: mod.path });
    }
  }

  for (const [name, className] of declared) {
    const mapped = Object.hasOwn(ELEMENT_CLASSES, name) ? ELEMENT_CLASSES[name] : undefined;
    if (!mapped) {
      errors.push(
        `${name}: missing from elements.json — add its entry, then run scripts/generate-element-lists.mjs --write`,
      );
    } else if (mapped !== className) {
      errors.push(
        `${name}: its class is "${className}", not "${mapped}" — set "className": "${className}" in elements.json`,
      );
    }
  }
  for (const name of Object.keys(ELEMENT_CLASSES)) {
    if (!declared.has(name)) {
      errors.push(
        `${name}: in elements.json but has no <name>/<name>.ts custom element in the manifest — emitTypes would emit an import from '<pkg>/${name}/element', which has no module behind it`,
      );
    }
  }
  for (const [tag, { className, path }] of misplaced) {
    warnings.push(
      `${tag}: ${className} is declared in ${path}, not <name>/<name>.ts — it cannot be typed by emitTypes and must stay out of ELEMENT_CLASSES`,
    );
  }

  for (const w of warnings) console.warn(`⚠ ${w}`);
  if (errors.length) {
    console.error(`\n✖ metadata check failed — ${errors.length} problem(s):`);
    for (const e of errors) console.error(`  ✖ ${e}`);
    process.exit(1);
  }
  console.log(
    `✓ metadata check passed (${meta.elements.length} elements, ${warnings.length} warning(s))`,
  );
}

main().catch((err) => {
  console.error('check-metadata failed to run:', err);
  process.exit(1);
});
