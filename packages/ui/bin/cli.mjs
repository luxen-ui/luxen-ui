#!/usr/bin/env node
/*
 * luxen-ui CLI — two subcommands:
 *
 *   import <noun>     Copy a CSS preset / token file into the project for
 *                     customization (see IMPORTABLES below).
 *
 *   generate-skill    Produce an Agent Skill folder named after your design
 *                     system, with prefix and brand tokens already applied.
 *                     Output is meant to be committed to your repo (e.g.
 *                     `.claude/skills/<name>/`).
 *
 * Run `luxen-ui --help` for usage.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';

const PKG_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PKG_VERSION = JSON.parse(readFileSync(resolve(PKG_ROOT, 'package.json'), 'utf-8')).version;

// =============================================================================
//  `import <noun>` — copies a Luxen preset / piece into your project.
// =============================================================================

const IMPORTABLES = {
  preset: {
    source: resolve(PKG_ROOT, 'dist/css/preset.css'),
    defaultDest: './luxen-preset.css',
    next: (importPath) => [
      'Next steps:',
      '  1. In your CSS entry, replace',
      "         @import 'luxen-ui/css/preset';",
      '     with',
      `         @import '${importPath}';`,
      '',
      '  2. Edit the file freely — swap any layer for your own',
      '     implementation, or import atomic pieces directly:',
      "         @import 'luxen-ui/css/base';     /* runtime only */",
      "         @import 'luxen-ui/css/tokens';   /* primitives, aliases, component tokens */",
      "         @import '@my-ds/colors';         /* your palette, after the tokens */",
    ],
  },
  tailwind: {
    source: resolve(PKG_ROOT, 'dist/css/tailwind/preset.css'),
    defaultDest: './luxen-tailwind.css',
    next: (importPath) => [
      'Next steps:',
      '  1. In your CSS entry, replace',
      "         @import 'luxen-ui/tailwind/preset';",
      '     with',
      `         @import '${importPath}';`,
      '',
      '  2. Uncomment any extended Tailwind palette families you want to use.',
      '',
      '  3. Add project-specific tokens (brand colors, custom fonts, etc.)',
      '     in the same file — they coexist with Luxen tokens.',
    ],
  },
  'design-tokens': {
    source: resolve(PKG_ROOT, 'dist/css/tokens/aliases.css'),
    defaultDest: './luxen-design-tokens.css',
    next: (importPath) => [
      'Next steps:',
      '  1. In your CSS entry, import it right after the Luxen preset:',
      "         @import 'luxen-ui/css/preset';   /* or luxen-ui/css/tokens */",
      `         @import '${importPath}';`,
      '     Both declare the aliases in `@layer theme`, so this later copy wins.',
      '     Keep the preset: it also carries the primitives and the component',
      '     tokens (--l-button-*, --l-popover-*, --l-form-control-*, …).',
      '     Loading the tokens split (tokens/primitives + tokens/aliases +',
      "     tokens/components) instead? Swap 'luxen-ui/css/tokens/aliases' for",
      '     this file: the aliases then load once.',
      '',
      `  2. Edit ${importPath} — every semantic alias is yours to`,
      '     repurpose (text-primary, bg-fill-brand, focus-ring, …).',
      "     Deleting an alias here keeps the preset's value; set it to",
      '     `initial` to unset it.',
      '',
      '  3. Tokens reference the palette via `var(--l-palette-*)`. Either keep the',
      '     Luxen primitives, or remap them (e.g. to Radix UI colors) after the',
      '     preset import so the aliases pick up your palette.',
    ],
  },
};

function cmdImport([noun, destArg]) {
  if (noun === '-h' || noun === '--help') usageImport(0);
  if (!noun) {
    console.error('✗ Missing noun after `import`. Try: luxen-ui import preset');
    usageImport(1);
  }
  const recipe = IMPORTABLES[noun];
  if (!recipe) {
    console.error(`✗ Don't know how to import "${noun}".`);
    console.error(`  Available: ${Object.keys(IMPORTABLES).join(', ')}`);
    process.exit(1);
  }

  const dest = destArg ?? recipe.defaultDest;
  const destPath = resolve(process.cwd(), dest);

  if (existsSync(destPath)) {
    console.error(`✗ ${dest} already exists. Move it aside or pass a different path.`);
    process.exit(1);
  }
  if (!existsSync(recipe.source)) {
    console.error(`✗ Source not found at ${recipe.source}.`);
    console.error('  Did luxen-ui finish installing? Try re-running install.');
    process.exit(1);
  }

  const content = readFileSync(recipe.source, 'utf8');
  mkdirSync(dirname(destPath), { recursive: true });
  writeFileSync(destPath, content, 'utf8');

  const importPath = dest.startsWith('.') || dest.startsWith('/') ? dest : `./${dest}`;
  console.log(`✓ Created ${relative(process.cwd(), destPath)}`);
  console.log('');
  for (const line of recipe.next(importPath)) console.log(line);
}

// =============================================================================
//  `generate-skill` — produce a brand-aware Agent Skill folder.
// =============================================================================

const DEFAULT_CONFIG = {
  name: 'luxen-ui',
  displayName: 'Luxen UI',
  description:
    "Build, edit, migrate, or review UI with Luxen UI, a CSS-first web component library. Provides CSS classes for native HTML elements plus custom elements (l-badge, l-dialog, l-toast). Use whenever a task touches UI in a project using Luxen UI — creating or styling interfaces, editing or refactoring existing components, reviewing UI, or migrating from another component library to Luxen (replacing another library's web components with Luxen elements). Each element has a per-element spec under references/.",
  // Prefixes use the Vite plugin convention: bare identifier without trailing
  // dash. `elementPrefix: 'pulse'` means tags are `<pulse-badge>`, type selectors
  // are `pulse-badge`. `cssPrefix: 'pulse'` controls `.pulse-button` classes,
  // `--pulse-*` custom properties, and `@keyframes pulse-*`.
  elementPrefix: 'l',
  cssPrefix: 'l',
  cssImportPath: 'luxen-ui/css',
  jsImportPath: 'luxen-ui',
  themeCss: null,
  out: null,
  // Mockup / Claude Design mode is off by default. It produces the heavy
  // standalone bundle (assets/<name>-standalone.{js,css}, ~1.7 MB committed),
  // assets/claude-design.md, references/mockups.md, and the "Mode 2" section in
  // SKILL.md. The common case (integration via npm + bundler, read by Claude
  // Code / Cursor) never needs these, so opt in with `--with-mockups` or
  // `mockups: true` in the config.
  mockups: false,
};

async function cmdGenerateSkill(args) {
  const opts = parseFlags(args);
  const config = await loadConfig(opts.config);
  const ctx = buildContext(config, opts);

  if (ctx.themeCss && !ctx.mockups) {
    console.warn(
      '⚠ themeCss is only applied to the standalone bundle, which is skipped without --with-mockups. Ignoring it.',
    );
  }

  await runGenerateSkill(ctx);

  console.log(`✓ Skill generated at ${relative(process.cwd(), ctx.outDir)}`);
  console.log('');
  console.log('Next steps:');
  console.log(`  • Commit ${ctx.outDir} so AI agents (and the rest of your team) can read it.`);
  if (!ctx.mockups) {
    console.log('  • Mockup / Claude Design assets were skipped (standalone bundle, mockups.md,');
    console.log('    claude-design.md). Re-run with --with-mockups to include them.');
  }
  console.log(`  • Re-run \`luxen-ui generate-skill\` whenever luxen-ui or your tokens change.`);
}

function parseFlags(argv) {
  const opts = {};
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--config') opts.config = argv[++i];
    else if (arg === '--out') opts.out = argv[++i];
    else if (arg === '--element-prefix') opts.elementPrefix = argv[++i];
    else if (arg === '--css-prefix') opts.cssPrefix = argv[++i];
    else if (arg === '--name') opts.name = argv[++i];
    else if (arg === '--theme-css') opts.themeCss = argv[++i];
    else if (arg === '--with-mockups') opts.mockups = true;
    else if (arg === '--no-mockups') opts.mockups = false;
    else if (arg === '-h' || arg === '--help') usageGenerateSkill(0);
    else {
      console.error(`✗ Unknown flag: ${arg}`);
      usageGenerateSkill(1);
    }
  }
  return opts;
}

async function loadConfig(configPath) {
  const candidates = configPath
    ? [resolve(process.cwd(), configPath)]
    : [resolve(process.cwd(), 'luxen.config.mjs'), resolve(process.cwd(), 'luxen.config.js')];
  for (const p of candidates) {
    if (existsSync(p)) {
      // eslint-disable-next-line no-await-in-loop -- early-return on first match, max 2 candidates
      const mod = await import(pathToFileURL(p).href);
      return mod.default ?? mod;
    }
  }
  if (configPath) {
    console.error(`✗ Config file not found: ${configPath}`);
    process.exit(1);
  }
  return {};
}

function buildContext(config, opts) {
  const merged = { ...DEFAULT_CONFIG, ...config, ...stripUndefined(opts) };
  // Sanity: prefixes must NOT end with a dash (matches Vite plugin convention).
  for (const k of ['elementPrefix', 'cssPrefix']) {
    if (merged[k].endsWith('-')) {
      console.error(
        `✗ Invalid ${k} "${merged[k]}" — drop the trailing dash (e.g. "pulse", not "pulse-").`,
      );
      process.exit(1);
    }
  }
  const outDir = resolve(process.cwd(), merged.out ?? `.claude/skills/${merged.name}`);
  return {
    ...merged,
    outDir,
    pkgRoot: PKG_ROOT,
    sourceVersion: PKG_VERSION,
  };
}

function stripUndefined(obj) {
  return Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined));
}

// --- Pipeline -----------------------------------------------------------------

async function runGenerateSkill(ctx) {
  ensureDir(ctx.outDir);
  ensureDir(join(ctx.outDir, 'references'));
  if (ctx.mockups) ensureDir(join(ctx.outDir, 'assets'));

  // 1. Read templates (hand-written) and pre-transformed element docs (build).
  const tplDir = resolve(ctx.pkgRoot, 'templates');
  const distTplDir = resolve(ctx.pkgRoot, 'dist/templates');

  if (!existsSync(distTplDir)) {
    console.error(`✗ Missing ${distTplDir}.`);
    console.error("  This directory is generated by luxen-ui's build. Reinstall the package.");
    process.exit(1);
  }

  const elements = JSON.parse(readFileSync(resolve(ctx.pkgRoot, 'elements.json'), 'utf-8'));
  const skillElements = elements.elements.filter((e) => e.inSkill);

  // 2. Compute template variables.
  const vars = {
    name: ctx.name,
    displayName: ctx.displayName,
    description: ctx.description.trim().replace(/\s+/g, ' '),
    elementPrefix: ctx.elementPrefix,
    cssPrefix: ctx.cssPrefix,
    sourceVersion: ctx.sourceVersion,
    cdnVersion: ctx.sourceVersion.split('.').slice(0, 2).join('.'),
    cssImportPath: ctx.cssImportPath,
    jsImportPath: ctx.jsImportPath,
    elementsTable: buildElementsTable(skillElements, ctx),
    elementsList: buildElementsList(skillElements),
    tagsList: buildTagsList(elements.elements),
    // Drives the conditional "Mode 2" section in SKILL.md ({{#mockups}}…).
    mockups: ctx.mockups,
  };

  // 3. Render SKILL.md + integration.md (always). claude-design.md is mockup-only.
  await renderTemplate(join(tplDir, 'SKILL.md.tpl'), join(ctx.outDir, 'SKILL.md'), vars, ctx);
  await renderTemplate(
    join(tplDir, 'integration.md.tpl'),
    join(ctx.outDir, 'references', 'integration.md'),
    vars,
    ctx,
  );
  await renderTemplate(
    join(tplDir, 'choosing-elements.md.tpl'),
    join(ctx.outDir, 'references', 'choosing-elements.md'),
    vars,
    ctx,
  );
  if (ctx.mockups) {
    await renderTemplate(
      join(tplDir, 'claude-design.md.tpl'),
      join(ctx.outDir, 'assets', 'claude-design.md'),
      vars,
      ctx,
    );
  }

  // 4. Per-element references (with prefix + package-name substitution).
  for (const el of skillElements) {
    const src = join(distTplDir, 'elements', `${el.name}.md`);
    const dst = join(ctx.outDir, 'references', `${el.name}.md`);
    const content = readFileSync(src, 'utf-8');
    const out = applyPackageName(applyPrefix(content, ctx), ctx);
    writeFileSync(dst, out, 'utf-8');
  }

  // 4a. Foundations guides (focus, …) — the "when and why" behind the tokens,
  // prepared at build time from packages/docs/foundations/*.md.
  const foundationsDir = join(distTplDir, 'foundations');
  if (existsSync(foundationsDir)) {
    ensureDir(join(ctx.outDir, 'references', 'foundations'));
    for (const file of readdirSync(foundationsDir).filter((f) => f.endsWith('.md'))) {
      const content = readFileSync(join(foundationsDir, file), 'utf-8');
      writeFileSync(
        join(ctx.outDir, 'references', 'foundations', file),
        applyPackageName(applyPrefix(content, ctx), ctx),
        'utf-8',
      );
    }
  }

  // 4b. Design-token reference — generated from the shipped token CSS, prefix-
  // substituted (`--l-*` → css prefix; Tailwind utility names pass through).
  writeFileSync(
    join(ctx.outDir, 'references', 'tokens.md'),
    applyPackageName(applyPrefix(buildTokensDoc(ctx), ctx), ctx),
    'utf-8',
  );

  // Everything below is mockup / Claude Design mode only — the standalone
  // bundle and the docs that point at it. Skipped unless `--with-mockups`.
  if (!ctx.mockups) return;

  // 5. mockups.md — rendered from template (local-assets paths, prefix-aware
  // since assets/cdn/ has been substituted to the consumer's prefix).
  await renderTemplate(
    join(tplDir, 'mockups.md.tpl'),
    join(ctx.outDir, 'references', 'mockups.md'),
    vars,
    ctx,
  );

  // 6. Standalone runtime bundle for mockup mode (assets/<name>-standalone.{js,css}).
  // Two files instead of a 150-file tree: one <link> + one <script> in any
  // mockup HTML loads the full library with the consumer's prefix and tokens.
  const standaloneJsSrc = resolve(ctx.pkgRoot, 'cdn/standalone.js');
  const standaloneCssSrc = resolve(ctx.pkgRoot, 'cdn/standalone.css');
  if (!existsSync(standaloneJsSrc) || !existsSync(standaloneCssSrc)) {
    console.error(
      `✗ cdn/standalone.{js,css} not found in ${ctx.pkgRoot}. Run \`pnpm build:standalone\` in luxen-ui first.`,
    );
    process.exit(1);
  }
  const jsDst = join(ctx.outDir, 'assets', `${ctx.name}-standalone.js`);
  const cssDst = join(ctx.outDir, 'assets', `${ctx.name}-standalone.css`);
  writeFileSync(
    jsDst,
    applyPackageName(applyPrefixJs(readFileSync(standaloneJsSrc, 'utf-8'), ctx), ctx),
    'utf-8',
  );
  writeFileSync(
    cssDst,
    applyPackageName(applyPrefixCss(readFileSync(standaloneCssSrc, 'utf-8'), ctx), ctx),
    'utf-8',
  );

  // 7. Optional theme override CSS — appended to the standalone CSS so it
  // overrides Luxen's default tokens. The consumer authored the file, so we
  // copy verbatim without prefix substitution.
  if (ctx.themeCss) {
    const themePath = resolve(process.cwd(), ctx.themeCss);
    if (!existsSync(themePath)) {
      console.error(`✗ themeCss not found: ${ctx.themeCss}`);
      process.exit(1);
    }
    const themeContent = readFileSync(themePath, 'utf-8');
    writeFileSync(
      cssDst,
      readFileSync(cssDst, 'utf-8') + '\n\n/* Theme overrides */\n' + themeContent,
      'utf-8',
    );
  }
}

// --- Helpers ------------------------------------------------------------------

function ensureDir(p) {
  mkdirSync(p, { recursive: true });
}

async function renderTemplate(srcPath, dstPath, vars, ctx) {
  const raw = readFileSync(srcPath, 'utf-8');
  const withVars = applyMustache(raw, vars);
  const withPrefix = applyPrefix(withVars, ctx);
  const final = applyPackageName(withPrefix, ctx);
  writeFileSync(dstPath, final, 'utf-8');
}

// Minimal Mustache: section blocks plus `{{var}}` substitution.
//   {{#key}}…{{/key}}  → kept only when vars[key] is truthy
//   {{^key}}…{{/key}}  → kept only when vars[key] is falsy (inverted)
// Sections don't nest. Stripping a multi-line block leaves a blank-line gap, so
// 3+ newlines are collapsed to 2 afterwards — safe here because none of the
// templates rely on triple newlines (verified at authoring time).
function applyMustache(content, vars) {
  content = content.replace(/\{\{\^(\w+)\}\}([\s\S]*?)\{\{\/\1\}\}/g, (m, key, inner) =>
    vars[key] ? '' : inner,
  );
  content = content.replace(/\{\{#(\w+)\}\}([\s\S]*?)\{\{\/\1\}\}/g, (m, key, inner) =>
    vars[key] ? inner : '',
  );
  content = content.replace(/\{\{(\w+)\}\}/g, (m, key) => (key in vars ? String(vars[key]) : m));
  return content.replace(/\n{3,}/g, '\n\n');
}

// Substitutes the npm package name `luxen-ui` with the consumer's name in
// quoted import paths — covers both `'luxen-ui'` (bare) and `'luxen-ui/...'`
// (sub-paths like `'luxen-ui/css/badge'`). The strict patterns (quote + exact
// name) avoid false positives on unrelated identifiers like
// `Symbol.for('luxen-dialog-scroll-lock')` (no closing quote on `luxen-ui`,
// continues with other text).
function applyPackageName(content, ctx) {
  const pkg = ctx.jsImportPath;
  if (pkg === 'luxen-ui') return content;
  return content
    .replace(/'luxen-ui'/g, `'${pkg}'`)
    .replace(/"luxen-ui"/g, `"${pkg}"`)
    .replace(/'luxen-ui\//g, `'${pkg}/`)
    .replace(/"luxen-ui\//g, `"${pkg}/`);
}

// Prefix substitution for markdown / generic text. Patterns are split by
// surface: tag-shaped patterns use elementPrefix (matching the Vite plugin's
// elementPrefix and registry.js), CSS-shaped patterns use cssPrefix (matching
// postcss-plugin-prefix). Quoted forms (e.g. `'l-'`) default to elementPrefix
// because they overwhelmingly refer to tag names in JS strings / JSON. When
// elementPrefix === 'l' and cssPrefix === 'l', this is a no-op.
function applyPrefix(content, ctx) {
  const { elementPrefix: e, cssPrefix: c } = ctx;
  if (e === 'l' && c === 'l') return content;
  // CSS classes live in `class="…"`. Every `l-` token there is a css-prefix
  // surface regardless of quoting — do this *before* the generic quoted-form
  // rules below, which assume a quoted `l-` is a tag name (true for JS/JSON
  // strings, false for HTML class attributes). Once a class value is rewritten
  // to the css prefix it carries no `l-` token, so the later rules skip it.
  content = applyClassAttrPrefix(content, c);
  return content
    .replace(/<l-/g, `<${e}-`)
    .replace(/<\/l-/g, `</${e}-`)
    .replace(/--l-/g, `--${c}-`)
    .replace(/\.l-/g, `.${c}-`)
    .replace(/"l-/g, `"${e}-`)
    .replace(/'l-/g, `'${e}-`)
    .replace(/`l-/g, `\`${e}-`)
    .replace(/ l-/g, ` ${e}-`)
    .replace(/\(l-/g, `(${e}-`)
    .replace(/\[l-/g, `[${e}-`)
    .replace(/,l-/g, `,${e}-`)
    .replace(/=l-/g, `=${e}-`)
    .replace(/\nl-/g, `\n${e}-`);
}

// Rewrites every `l-` token inside an HTML `class="…"` / `class='…'` value to
// the css prefix. Classes are a css-prefix surface (mirrors `.l-` in
// applyPrefixCss), but in markdown they appear quoted inside class attributes,
// where applyPrefix's quoted-form rules would otherwise mistake them for tag
// names. When cssPrefix === 'l' this is a no-op.
function applyClassAttrPrefix(content, c) {
  return content.replace(
    /class=(["'])(.*?)\1/g,
    (_, q, val) => `class=${q}${val.replace(/\bl-/g, `${c}-`)}${q}`,
  );
}

// Prefix substitution for CSS files. Three surfaces, two prefixes (mirrors
// postcss-plugin-prefix):
//   - CSS variables  `--l-*`  → cssPrefix
//   - Class selectors `.l-*`  → cssPrefix
//   - Type selectors  `l-foo { ... }`, `l-foo:hover`, `, l-foo`  → elementPrefix
// The type-selector pattern matches `l-` only at positions where a CSS selector
// can start (line start, whitespace, comma, combinators), to avoid touching the
// `l-` inside `--l-`, `.l-`, `--prefix-l-something`, etc.
function applyPrefixCss(content, ctx) {
  const { elementPrefix: e, cssPrefix: c } = ctx;
  if (e === 'l' && c === 'l') return content;
  return content
    .replace(/--l-/g, `--${c}-`)
    .replace(/\.l-/g, `.${c}-`)
    .replace(/(^|[\s,>+~(])l-/gm, `$1${e}-`);
}

// Prefix substitution for the standalone JS bundle: registry initialisers,
// tag-name string literals, shadow-DOM CSS inlined as JS strings, and (if
// included) custom-elements.json. The bundle is built unminified so these
// patterns are stable.
function applyPrefixJs(content, ctx) {
  const { elementPrefix: e, cssPrefix: c } = ctx;
  if (e === 'l' && c === 'l') return content;
  return (
    content
      .replace(/'l-/g, `'${e}-`)
      .replace(/"l-/g, `"${e}-`)
      .replace(/--l-/g, `--${c}-`)
      // Registry initialisers — match the standalone bundle's unminified form:
      //   var _elementPrefix = "l";  →  var _elementPrefix = "pulse";
      //   var _cssPrefix = "l";      →  var _cssPrefix = "p";
      .replace(/_elementPrefix = "l"/g, `_elementPrefix = "${e}"`)
      .replace(/_cssPrefix = "l"/g, `_cssPrefix = "${c}"`)
  );
}

function buildElementsTable(elements, ctx) {
  const lines = [
    '| Element | Type | Selector | Reference |',
    '|---------|------|----------|-----------|',
  ];
  for (const e of elements) {
    // A native element driven by an attribute (`a[data-deferred-to]`) is not a
    // CSS class: it is an HTML attribute plus a script to import.
    const isAttribute = e.kind === 'native' && /^\w+\[[\w-]+\]$/.test(e.selector ?? '');
    const type = isAttribute
      ? 'HTML attribute'
      : e.kind === 'native'
        ? 'CSS class'
        : 'Custom element';
    // CSS classes use cssPrefix; custom elements use elementPrefix.
    const prefix = e.kind === 'native' ? ctx.cssPrefix : ctx.elementPrefix;
    const sel =
      e.selector ?? (e.kind === 'native' ? `.${prefix}-${e.name}` : `<${prefix}-${e.name}>`);
    // Selector overrides (e.g. `.l-close`) need manual prefix swap. Choose the
    // right prefix based on the leading character (`<` = tag, `.` = class).
    const finalSel = e.selector
      ? e.selector.replace(/^([<.])l-/, (_, ch) =>
          ch === '<' ? `<${ctx.elementPrefix}-` : `.${ctx.cssPrefix}-`,
        )
      : sel;
    lines.push(`| ${e.displayName} | ${type} | \`${finalSel}\` | [${e.name}.md](${e.name}.md) |`);
  }
  return lines.join('\n');
}

function buildElementsList(elements) {
  return elements.map((e) => e.displayName).join(', ') + '.';
}

// Builds references/tokens.md from the shipped token CSS — a read-only inventory
// of the design system's semantic surface so an agent uses real tokens instead
// of improvising values. Two sources:
//   - dist/css/tokens/aliases.css   → the `--l-*` custom properties + their
//     descriptions (consumers reference these directly in element CSS knobs).
//   - dist/css/tailwind/preset.css  → the semantic Tailwind utility classes
//     (`text-primary`, `bg-fill-brand`, `border-interactive`, …) generated from
//     those aliases.
// The result is run through applyPrefix at the call site, so `--l-*` becomes the
// consumer's css prefix; Tailwind utility names are unprefixed and pass through.
const TOKEN_GROUPS = [
  { title: 'Text colors', test: (n) => n.startsWith('--l-color-text-') },
  { title: 'Backgrounds', test: (n) => /^--l-color-(surface|bg-)/.test(n) },
  { title: 'Borders & dividers', test: (n) => /^--l-color-(border|divider)/.test(n) },
  { title: 'Effects', test: (n) => /^--l-(backdrop|focus-ring)/.test(n) },
  { title: 'Control sizes', test: (n) => n.startsWith('--l-size-control-') },
];

function buildTokensDoc(ctx) {
  const aliasesPath = resolve(ctx.pkgRoot, 'dist/css/tokens/aliases.css');
  const presetPath = resolve(ctx.pkgRoot, 'dist/css/tailwind/preset.css');
  if (!existsSync(aliasesPath)) {
    console.error(`✗ Missing ${aliasesPath}.`);
    console.error("  This file is generated by luxen-ui's build. Reinstall the package.");
    process.exit(1);
  }

  // Each entry is a single `/* description */` immediately above a `--l-…:`
  // property. The tempered `(?:(?!\*\/)[\s\S])*?` keeps the comment body from
  // spanning across `*/`, so the file-header comments don't get glued onto the
  // first token's description.
  const aliases = readFileSync(aliasesPath, 'utf-8');
  const entries = [];
  const varRe = /\/\*((?:(?!\*\/)[\s\S])*?)\*\/\s*(--l-[\w-]+)\s*:/g;
  for (let m; (m = varRe.exec(aliases));) {
    entries.push({ name: m[2], desc: m[1].replace(/\s+/g, ' ').trim() });
  }

  const groups = TOKEN_GROUPS.map((g) => ({
    title: g.title,
    rows: entries.filter((e) => g.test(e.name)),
  })).filter((g) => g.rows.length);
  const otherRows = entries.filter((e) => !TOKEN_GROUPS.some((g) => g.test(e.name)));
  if (otherRows.length) groups.push({ title: 'Other', rows: otherRows });

  const sections = groups.map((g) => {
    const rows = g.rows.map((r) => `| \`${r.name}\` | ${r.desc} |`).join('\n');
    return `### ${g.title}\n\n| Token | Usage |\n|-------|-------|\n${rows}`;
  });

  // Semantic Tailwind utilities from the preset's @theme inline namespaces.
  const utilities = buildUtilityClasses(presetPath);

  const parts = [
    `# ${ctx.displayName} — design tokens`,
    '',
    'Read-only reference for the design system. Use these semantic tokens and utility classes for colors, spacing, and typography instead of arbitrary values — they adapt to theming and dark mode automatically.',
    '',
    '## CSS custom properties',
    '',
    'Reference these in element CSS custom properties and your own styles (e.g. `color: var(--l-color-text-secondary)`).',
    '',
    sections.join('\n\n'),
  ];
  if (utilities) parts.push('', '## Utility classes', '', utilities);
  return parts.join('\n') + '\n';
}

// Maps the preset's semantic per-property namespaces to their Tailwind utility
// prefixes. Skips commented-out lines (palette families the consumer can opt in).
const UTILITY_NAMESPACES = [
  { ns: '--text-color-', util: 'text-' },
  { ns: '--background-color-', util: 'bg-' },
  { ns: '--border-color-', util: 'border-' },
];

function buildUtilityClasses(presetPath) {
  if (!existsSync(presetPath)) return '';
  const lines = readFileSync(presetPath, 'utf-8').split('\n');
  const blocks = [];
  for (const { ns, util } of UTILITY_NAMESPACES) {
    const names = [];
    for (const raw of lines) {
      const line = raw.trim();
      if (line.startsWith('/*') || line.startsWith('*')) continue;
      const m = line.match(new RegExp(`^${ns}([\\w-]+)\\s*:`));
      if (m) names.push(`\`${util}${m[1]}\``);
    }
    if (names.length) blocks.push(`- **${util}***: ${names.join(', ')}`);
  }
  if (!blocks.length) return '';
  return ['Semantic utility classes generated from the tokens above:', '', ...blocks].join('\n');
}

// Builds the comma-separated `l-foo` tag list for mockups.md (from manifest
// entries flagged `inMockups`, excluding native CSS-only elements). The result
// is processed by applyPrefix at render time, so the tags reflect the consumer's
// rebrand if any.
function buildTagsList(allElements) {
  return (
    allElements
      .filter((e) => e.inMockups && e.kind !== 'native')
      .map((e) => `\`l-${e.name}\``)
      .join(', ') + '.'
  );
}

// =============================================================================
//  Command dispatcher
// =============================================================================

function usageImport(code = 1) {
  const log = code === 0 ? console.log : console.error;
  log('Usage: luxen-ui import <noun> [path]');
  log('');
  log('Copies a file out of luxen-ui into your project, at [path] or the default below.');
  log('');
  log('Nouns:            Copied from                   Written to (default)');
  log('  preset          luxen-ui/css/preset           ./luxen-preset.css');
  log('  tailwind        luxen-ui/tailwind/preset      ./luxen-tailwind.css');
  log('  design-tokens   luxen-ui/css/tokens/aliases   ./luxen-design-tokens.css');
  process.exit(code);
}

function usageGenerateSkill(code = 1) {
  console.error('Usage: luxen-ui generate-skill [flags]');
  console.error('');
  console.error('Flags:');
  console.error('  --config <path>           Config file (default: ./luxen.config.mjs)');
  console.error('  --name <name>             Skill name (default: luxen-ui)');
  console.error('  --element-prefix <p>      Tag prefix without trailing dash (default: l)');
  console.error(
    '  --css-prefix <p>          CSS class/var prefix without trailing dash (default: l)',
  );
  console.error('  --theme-css <path>        Optional CSS file with token overrides');
  console.error(
    '  --with-mockups            Also emit the standalone bundle + mockup/Claude Design',
  );
  console.error('                            docs (off by default)');
  console.error('  --out <path>              Output dir (default: .claude/skills/<name>)');
  console.error('');
  console.error('Config file (luxen.config.mjs) takes the same keys, plus identity:');
  console.error('  export default {');
  console.error("    name: 'pulse',");
  console.error("    displayName: 'Pulse',");
  console.error("    description: '...',");
  console.error("    elementPrefix: 'pulse',");
  console.error("    cssPrefix: 'pulse',");
  console.error("    themeCss: 'src/styles/tokens.css',");
  console.error('    mockups: true,   // emit standalone bundle + mockup docs');
  console.error("    out: '.claude/skills/pulse',");
  console.error('  }');
  console.error('');
  console.error('The Vite plugin (luxen-ui/vite-plugin) reads the same file —');
  console.error('keep elementPrefix/cssPrefix in sync between dev and skill generation.');
  process.exit(code);
}

function usage(code = 1) {
  console.error('Usage: luxen-ui <command> [args]');
  console.error('');
  console.error('Commands:');
  console.error('  import <noun> [path]  Copy a CSS preset / token file into the project.');
  console.error('  generate-skill        Produce a brand-aware Agent Skill folder.');
  console.error('');
  console.error('Run `luxen-ui <command> --help` for command-specific flags.');
  process.exit(code);
}

// Run the dispatcher only when executed directly as a CLI — guarded so the
// module can be imported by tests (which exercise the pure prefix helpers
// below) without triggering argv parsing / process.exit.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [, , command, ...rest] = process.argv;

  if (!command || command === '-h' || command === '--help') usage(0);

  if (command === 'import') cmdImport(rest);
  else if (command === 'generate-skill') await cmdGenerateSkill(rest);
  else {
    console.error(`✗ Unknown command: ${command}`);
    usage(1);
  }
}

export { applyPrefix, applyClassAttrPrefix, applyPrefixCss, applyPackageName };
