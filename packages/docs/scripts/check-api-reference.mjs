/*
 * check-api-reference.mjs — checks that the element pages show the metadata of
 * the elements (packages/ui/dist/metadata, written by the `luxen-ui` build).
 *
 * Fails (exit 1) on:
 *
 *   1. An `<ApiTable element="x" section="y" />` whose element is unknown, whose
 *      section name is invalid, or whose section resolves to an EMPTY array (it
 *      would render blank — i.e. a mis-route or a real gap).
 *   2. An `<ElementSpec element="x" />` whose element is unknown.
 *   3. A page whose `## API reference` headings are out of the canonical order,
 *      misspelled, or labelled differently from the table they hold.
 *   4. A documented element whose pages never render one of its non-empty
 *      metadata sections (states, parts, methods…): it would be silently missing.
 *
 * Usage: node packages/docs/scripts/check-api-reference.mjs
 */
import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const PAGES_DIR = fileURLToPath(new URL('../elements', import.meta.url));
const META_PATH = fileURLToPath(new URL('../../ui/dist/metadata/index.json', import.meta.url));

const VALID_SECTIONS = new Set([
  'properties',
  'attributes',
  'events',
  'methods',
  'slots',
  'cssClasses',
  'cssParts',
  'cssStates',
  'cssProperties',
  'commands',
  'examples',
]);

// 3: the `## API reference` section of every element doc lists its `###`
// headings in one canonical order — the HTML/JS API first, then the CSS API —
// so every page reads the same way. A sub-element's sections (headed
// "`input-group` CSS classes") come after the main element's, in the same order,
// and every metadata table sits under the heading of its own element and
// section. A heading not in the list (e.g. `ToastOptions`, the options object
// of `toast()`) is a companion of the section right above it: it is not ranked
// and may only hold inline `:data` tables, never metadata-driven ones.
const API_SECTION_ORDER = [
  ['Importing', []],
  ['Attributes & Properties', ['properties', 'attributes']],
  ['Methods', ['methods']],
  ['Commands', ['commands']],
  ['Events', ['events']],
  ['Slots', ['slots']],
  ['CSS parts', ['cssParts']],
  ['Custom states', ['cssStates']],
  ['CSS classes', ['cssClasses']],
  ['CSS custom properties', ['cssProperties']],
];
const API_SECTION_NAMES = API_SECTION_ORDER.map(([name]) => name);
const API_SECTION_DATA = new Map(API_SECTION_ORDER);
// Lowercased spellings → canonical heading, so "CSS Parts" or "Properties" is
// reported as a misspelling instead of slipping through as a companion.
const API_SECTION_SPELLINGS = new Map([
  ...API_SECTION_NAMES.map((name) => [name.toLowerCase(), name]),
  ['attributes', 'Attributes & Properties'],
  ['properties', 'Attributes & Properties'],
  ['custom properties', 'CSS custom properties'],
]);

function checkApiReferenceOrder(file, src) {
  const start = src.search(/^## API reference\s*$/m);
  if (start === -1) return [];
  // Ignore code fences; the backreference closes a fence only on a run of
  // backticks as long as the one that opened it, so nested fences pair up.
  const api = src.slice(start).replace(/^(`{3,})[\s\S]*?^\1/gm, '');
  const end = api.slice(1).search(/^## /m);
  const body = end === -1 ? api : api.slice(0, end + 1);
  const mainElement = file.replace(/\.md$/, '');

  const problems = [];
  const sections = body.split(/^### /m).slice(1);
  let lastRank = -1;
  let lastGroup = null;
  const seenGroups = new Set();
  for (const section of sections) {
    const heading = section.slice(0, section.indexOf('\n')).trim();
    const [, group = null, name] = heading.match(/^(?:`([^`]+)`\s+)?(.*)$/);
    const where = `${file}: API reference "### ${heading}"`;
    const tables = [...section.matchAll(/<ApiTable\s([^>]*?)\/>/g)]
      .map((m) => ({
        element: m[1].match(/\belement="([^"]*)"/)?.[1],
        section: m[1].match(/\bsection="([^"]*)"/)?.[1],
      }))
      .filter((t) => t.element); // inline :data tables carry no element

    const canonical = API_SECTION_SPELLINGS.get(name.toLowerCase());
    if (!canonical) {
      // Companion section: a metadata table here means a mislabelled section.
      for (const t of tables) {
        problems.push(
          `${where} holds <ApiTable element="${t.element}" section="${t.section}" /> — put it under its own "### ${t.element === mainElement ? '' : `\`${t.element}\` `}<section>" heading`,
        );
      }
      continue;
    }
    if (canonical !== name) {
      problems.push(`${where} — write "${canonical}"`);
    }

    if (group !== lastGroup) {
      if (group === null || seenGroups.has(group)) {
        problems.push(
          `${where} — keep each element's sections together, main element first, then each sub-element`,
        );
      }
      seenGroups.add(group);
      lastGroup = group;
      lastRank = -1;
    }
    const rank = API_SECTION_NAMES.indexOf(canonical);
    if (rank <= lastRank) {
      problems.push(`${where} is out of order — expected: ${API_SECTION_NAMES.join(' → ')}`);
    }
    lastRank = rank;

    // The heading must match the data its tables render: same element (the
    // backticked sub-element, else the page's own) and an allowed section.
    const allowed = API_SECTION_DATA.get(canonical);
    for (const t of tables) {
      if (t.element !== (group ?? mainElement)) {
        problems.push(
          `${where} renders element="${t.element}", which belongs under another heading`,
        );
      }
      if (allowed.length && !allowed.includes(t.section)) {
        problems.push(
          `${where} renders section="${t.section}", which belongs under another heading`,
        );
      }
    }
  }
  return problems;
}

async function main() {
  const meta = JSON.parse(await readFile(META_PATH, 'utf-8'));
  const byName = new Map(meta.elements.map((e) => [e.name, e]));
  const errors = [];

  const files = (await readdir(PAGES_DIR)).filter((f) => f.endsWith('.md'));
  const docSources = await Promise.all(
    files.map(async (file) => [file, await readFile(join(PAGES_DIR, file), 'utf-8')]),
  );

  // 1–2: every doc reference resolves to real, non-empty data.
  // `element#section` pairs the docs render, for 4 below.
  const rendered = new Set();
  for (const [file, src] of docSources) {
    for (const m of src.matchAll(/<ApiTable\s+([^>]*?)\/>/g)) {
      const attrs = m[1];
      if (!/\belement=/.test(attrs)) continue; // inline :data table — not metadata-driven
      const element = attrs.match(/element="([^"]*)"/)?.[1];
      const section = attrs.match(/section="([^"]*)"/)?.[1];
      rendered.add(`${element}#${section}`);
      const el = byName.get(element);
      if (!el) {
        errors.push(`${file}: <ApiTable> references unknown element "${element}"`);
        continue;
      }
      if (!VALID_SECTIONS.has(section)) {
        errors.push(`${file}: <ApiTable element="${element}"> invalid section "${section}"`);
        continue;
      }
      if (!Array.isArray(el[section]) || el[section].length === 0) {
        errors.push(
          `${file}: <ApiTable element="${element}" section="${section}" /> resolves to an empty section (mis-route or missing source metadata)`,
        );
      }
    }

    for (const m of src.matchAll(/<ElementSpec\s+([^>]*?)\/>/g)) {
      const attrs = m[1];
      if (!/\belement=/.test(attrs)) continue;
      const element = attrs.match(/element="([^"]*)"/)?.[1];
      if (!byName.get(element)) {
        errors.push(`${file}: <ElementSpec> references unknown element "${element}"`);
      }
    }

    errors.push(...checkApiReferenceOrder(file, src));
  }

  // 4: an element documented anywhere renders every section its metadata
  // holds. A new `@cssstate`, `@csspart` or method would otherwise reach the
  // generated skill but never the docs page, and nothing on the page hints at
  // what is missing. `examples` is not a reference table.
  const documented = new Set([...rendered].map((pair) => pair.split('#')[0]));
  for (const el of meta.elements) {
    if (!documented.has(el.name)) continue;
    for (const section of VALID_SECTIONS) {
      if (section === 'examples' || !el[section]?.length) continue;
      if (rendered.has(`${el.name}#${section}`)) continue;
      const names = el[section].map((entry) => entry.name || '(default)').join(', ');
      errors.push(
        `${el.name}: has ${section} (${names}) but no docs page renders <ApiTable element="${el.name}" section="${section}" />`,
      );
    }
  }

  if (errors.length) {
    console.error(`\n✖ API reference check failed — ${errors.length} problem(s):`);
    for (const e of errors) console.error(`  ✖ ${e}`);
    process.exit(1);
  }
  console.log(`✓ API reference check passed (${files.length} pages)`);
}

main().catch((err) => {
  console.error('check-api-reference failed to run:', err);
  process.exit(1);
});
