#!/usr/bin/env node
// Checks every <AccessibilityTable> against .claude/rules/docs-accessibility.md.
//
//   node packages/docs/scripts/check-a11y-tables.mjs            → status of every page
//   node packages/docs/scripts/check-a11y-tables.mjs tabs badge → check these pages, exit 1 on error
//   node packages/docs/scripts/check-a11y-tables.mjs --strict   → every page must pass (run by `check`)
//
// It only catches what is mechanical (shape, wording tells, links). Whether a
// row is in the right group, or true, still needs a reader.
//
// It also keeps the page of an element whose class extends another element's
// class (l-drawer and l-alert-dialog extend l-dialog) in step with its parent's
// page: every Built in row of the parent must be there, in the same order and
// with the same references. See `checkInheritance` below.
//
// Every element page also names the APG patterns the element follows, in the same
// panel at the same place, or is listed as having none. See `checkPatterns`.
//
// References are checked against a11y-criteria.json, the official lists of
// WCAG 2.2 success criteria and RGAA 4.1.2 criteria: a number that does not
// exist, a URL that leads to another criterion, or an RGAA criterion paired
// with a WCAG criterion it does not implement, fails. See `checkReferences`.

import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { basename, dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  ACCESSIBILITY_TABLE,
  APG_PATTERN,
  evaluateArray,
  readAccessibilityTable,
} from './a11y-table.mjs';
import { APG_PATTERN_ICONS } from '../.vitepress/components/element-page/apg-pattern-icons.js';

const CRITERIA = JSON.parse(
  readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'a11y-criteria.json'), 'utf8'),
);

const docsRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const elementsRoot = join(dirname(fileURLToPath(import.meta.url)), '../../ui/src/elements');
const DIRS = ['elements', 'foundations', 'forms'];

const MAX_TITLE = 48;
// Counted after `vp check --fix`, which puts one attribute per line.
const MAX_SNIPPET_LINES = 8;
// Details are background, folded under a row: past this they belong on the page.
const MAX_DETAILS_WORDS = 120;

// Topic labels: they name a subject instead of stating something.
const LABELS = new Set(
  [
    'role',
    'roles',
    'accessible name',
    'accessible description',
    'focus',
    'focus management',
    'focus restoration',
    'focus order',
    'focus visible',
    'focus ring',
    'motion',
    'reduced motion',
    'color',
    'colour',
    'contrast',
    'color contrast',
    'non-text contrast',
    'keyboard',
    'target size',
    'size',
    'icon',
    'state',
    'structure',
    'landmark',
    'live region',
    'order',
    'orientation',
    'headings',
    'validation',
    'description',
  ].map((s) => s.toLowerCase()),
);
const LABEL_SUFFIX =
  /\b(state|name|management|restoration|role|region|purpose|integration|policy)$/i;

// Wording that gives away a consumer obligation sitting in `:data`.
const OBLIGATION = /\b(must|needs?|requires?|should|consumer|make sure|ensure)\b/i;
// "Group" is left out: it opens fact titles too ("Group named from `label`").
const IMPERATIVE = /^(provide|set|add|wrap|pair|keep|use|put|give|write|do not|don[’']t)\b/i;
const FILLER = /^(always|never)\b/i;

const REF = /\[([^\]]+)\]\(([^)]+)\)/g;
const REF_LABEL = /^(WCAG|RGAA) \d+(\.\d+)+$/;
const REF_URL = {
  WCAG: 'https://www.w3.org/WAI/WCAG22/Understanding/',
  RGAA: 'https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#',
};
// A named reference that should be a link when it appears as bare text.
const NAMED_REFERENCE = /\b(APG|WAI-ARIA Authoring Practices|ARIA Authoring Practices)\b/;

const APG_URL = 'https://www.w3.org/WAI/ARIA/apg/patterns/';
// Every pattern of the APG index, by the last part of its URL. The gloss some
// titles carry, "Accordion (Sections With Show/Hide Functionality)", is left out.
const APG_NAMES = {
  accordion: 'Accordion',
  alert: 'Alert',
  alertdialog: 'Alert and Message Dialogs',
  breadcrumb: 'Breadcrumb',
  button: 'Button',
  carousel: 'Carousel',
  checkbox: 'Checkbox',
  combobox: 'Combobox',
  'dialog-modal': 'Dialog (Modal)',
  disclosure: 'Disclosure',
  feed: 'Feed',
  grid: 'Grid',
  landmarks: 'Landmarks',
  link: 'Link',
  listbox: 'Listbox',
  menubar: 'Menu and Menubar',
  'menu-button': 'Menu Button',
  meter: 'Meter',
  radio: 'Radio Group',
  slider: 'Slider',
  'slider-multithumb': 'Slider (Multi-Thumb)',
  spinbutton: 'Spinbutton',
  switch: 'Switch',
  table: 'Table',
  tabs: 'Tabs',
  toolbar: 'Toolbar',
  tooltip: 'Tooltip',
  treeview: 'Tree View',
  treegrid: 'Treegrid',
  windowsplitter: 'Window Splitter',
};
// Elements the APG has no pattern for, or that leave the closest one out on
// purpose (tab-nav is not Tabs, button-group is not a Toolbar).
const WITHOUT_PATTERN = new Set([
  'avatar',
  'badge',
  'button-group',
  'color-scheme-icon',
  'divider',
  'file-input',
  'icon',
  'input',
  'kbd',
  'otp-input',
  'progress',
  'qr-code',
  'skeleton',
  'spinner',
  'sticky-bar',
  'tab-nav',
  'tag',
  'textarea',
]);

const withoutLinks = (s) => s.replace(REF, '');

function resolvePage(arg) {
  const candidates = [
    arg,
    `${arg}.md`,
    ...DIRS.flatMap((d) => [join(d, arg), join(d, `${arg}.md`)]),
  ];
  const hit = candidates
    .map((c) => join(docsRoot, c))
    .find((p) => existsSync(p) && p.endsWith('.md'));
  if (!hit) throw new Error(`No docs page matches "${arg}"`);
  return hit;
}

function allPages() {
  return DIRS.flatMap((d) =>
    existsSync(join(docsRoot, d))
      ? readdirSync(join(docsRoot, d))
          .filter((f) => f.endsWith('.md'))
          .map((f) => join(docsRoot, d, f))
      : [],
  ).filter((p) => readFileSync(p, 'utf8').includes('<AccessibilityTable'));
}

function checkRow(row, group, slots, problems) {
  const where = `${group} "${row.Check ?? '?'}"`;
  const fail = (msg) => problems.push(`${where}: ${msg}`);

  if (!row.Check) return fail('missing `Check`');
  const title = row.Check.trim();
  const plain = title.replace(/`/g, '');

  if (plain.length > MAX_TITLE) fail(`title is ${plain.length} characters, ${MAX_TITLE} at most`);
  if (/[.:]$/.test(title)) fail('title ends with punctuation');
  if (plain.split(/\s+/).length < 2) {
    fail('one-word title — write an instruction (Your part) or a fact (Built in)');
  } else if (
    LABELS.has(plain.toLowerCase()) ||
    LABEL_SUFFIX.test(title.replace(/`[^`]*`/g, '').trim())
  ) {
    fail('title is a topic label — write an instruction (Your part) or a fact (Built in)');
  }
  if (group === 'rules' && FILLER.test(plain)) fail('drop "Always" / turn "Never" into "Don’t"');

  for (const field of ['Description', 'Note']) {
    const text = row[field];
    if (text === undefined) continue;
    if (!text.trim()) fail(`empty \`${field}\` — omit it`);
    if (text.trim().endsWith('.')) fail(`\`${field}\` ends with a period`);
    if (NAMED_REFERENCE.test(withoutLinks(text)))
      fail(`\`${field}\` names a reference without linking it`);
  }
  if (
    row.Description &&
    row.Description.replace(/`/g, '').trim().toLowerCase() === plain.toLowerCase()
  ) {
    fail('`Description` restates the title — omit it');
  }

  if (group === 'data') {
    const text = `${plain} ${row.Description ?? ''}`;
    if (OBLIGATION.test(text) || IMPERATIVE.test(row.Description ?? '') || IMPERATIVE.test(plain)) {
      fail('reads as a consumer obligation — move it to `:rules` (or reword it as a fact)');
    }
    if (/\bautomatically\b|^native\b/i.test(plain)) {
      fail(
        'title states the mechanism — state what the cited criterion checks ("Dialog role exposed")',
      );
    }
    if (row.Code) fail('`Code` is for `:rules` rows only');
  }

  if (row.WCAG) {
    const refs = [...row.WCAG.matchAll(REF)];
    if (!refs.length) fail('`WCAG` holds no `[WCAG 1.4.3](url)` link');
    for (const [, label, url] of refs) {
      if (!REF_LABEL.test(label)) fail(`reference "${label}" is not "WCAG n.n.n" / "RGAA n.n"`);
      else if (!url.startsWith(REF_URL[label.split(' ')[0]]))
        fail(`reference "${label}" has an unexpected URL`);
    }
    checkReferences(refs, fail);
  }

  if (row.Details) {
    const slot = slots.get(row.Details);
    if (!slot?.text) return fail(`no \`<template #${row.Details}>\` slot with Markdown in it`);
    slot.used = true;
    if (slot.fence)
      fail(`details "${row.Details}" hold only a code block — name the slot with \`Code\``);
    const prose = withoutLinks(slot.text.replace(/```[\s\S]*?```/g, ''));
    const words = slot.text.replace(REF, '$1').split(/\s+/).filter(Boolean).length;
    if (words > MAX_DETAILS_WORDS)
      fail(`details "${row.Details}" are ${words} words, ${MAX_DETAILS_WORDS} at most`);
    if (NAMED_REFERENCE.test(prose))
      fail(`details "${row.Details}" name a reference without linking it`);
    if (row.Details === row.Code) fail('`Details` and `Code` name the same slot');
  }

  if (row.Code) {
    const slot = slots.get(row.Code);
    if (!slot?.fence) return fail(`no \`<template #${row.Code}>\` slot with a fenced block`);
    slot.used = true;
    const lines = slot.code.trimEnd().split('\n').length;
    if (!slot.lang) fail(`snippet "${row.Code}" has no language on its fence`);
    if (lines > MAX_SNIPPET_LINES)
      fail(`snippet "${row.Code}" is ${lines} lines, ${MAX_SNIPPET_LINES} at most`);
  }
}

// A reference is only worth its link if it is the right one. Numbers cited
// from memory drift: "RGAA 12.13" does not exist, "RGAA 13.10" is about
// complex gestures and not target size.
function checkReferences(refs, fail) {
  const cited = { WCAG: [], RGAA: [] };
  for (const [, label, url] of refs) {
    if (!REF_LABEL.test(label)) continue;
    const [standard, number] = label.split(' ');
    const criterion = CRITERIA[standard.toLowerCase()][number];
    if (!criterion) {
      fail(`"${label}" does not exist — see scripts/a11y-criteria.json`);
      continue;
    }
    cited[standard].push(number);
    const target = url.slice(REF_URL[standard].length).replace(/[#?].*$/, '');
    const expected = standard === 'WCAG' ? criterion.slug : number;
    if (url.startsWith(REF_URL[standard]) && target !== expected)
      fail(`"${label}" links to "${target}", its page is "${expected}"`);
  }
  // RGAA implements WCAG: each criterion lists the success criteria it covers.
  // A pair outside that list means one of the two is the wrong reference.
  if (!cited.WCAG.length) return;
  for (const number of cited.RGAA) {
    const covers = CRITERIA.rgaa[number].wcag;
    if (!covers.some((sc) => cited.WCAG.includes(sc)))
      fail(
        `"RGAA ${number}" covers WCAG ${covers.join(', ')}, none of which is cited — "${CRITERIA.rgaa[number].title}"`,
      );
  }
}

// Links to a criterion outside the `WCAG` field (a `Description`, a details
// slot) are not paired, but still have to lead somewhere.
const UNDERSTANDING = /https:\/\/www\.w3\.org\/WAI\/WCAG22\/Understanding\/([\w-]+)/g;
const RGAA_ANCHOR =
  /https:\/\/accessibilite\.numerique\.gouv\.fr\/methode\/criteres-et-tests\/#([\d.]+)/g;
const WCAG_SLUGS = new Set(Object.values(CRITERIA.wcag).map((sc) => sc.slug));

// The blocks of “Order of the rows”, in their order: the only `Category` values.
const CATEGORIES = ['Roles and names', 'Focus and keyboard', 'Motion', 'Pointer', 'Display'];
// A Built in group this long shows its blocks under headings; a shorter one doesn't.
const CATEGORY_THRESHOLD = 12;
// Blocks that stand alone only with two rows or more: a single row goes to Display.
const FOLDED = new Set(['Motion', 'Pointer']);

// `Category` is all or nothing: every row of a Built in group of
// CATEGORY_THRESHOLD rows or more, none elsewhere (`:rules` never). Each
// category is one block, in the order above: a heading shows each time it
// changes, so a category met again further down would show twice.
function checkCategories(rows, group, problems) {
  const categories = rows.map((row) => (typeof row === 'string' ? undefined : row.Category));
  const used = categories.some(Boolean);
  if (group === 'rules') {
    if (used) problems.push('rules: `Category` is for Built in rows only');
    return;
  }
  if (rows.length < CATEGORY_THRESHOLD) {
    if (used)
      problems.push(
        `${group}: ${rows.length} rows, under ${CATEGORY_THRESHOLD}: drop \`Category\``,
      );
    return;
  }
  if (!used) {
    problems.push(`${group}: ${rows.length} rows: give each one a \`Category\``);
    return;
  }
  const counts = new Map();
  let last = -1;
  categories.forEach((category, i) => {
    if (category) counts.set(category, (counts.get(category) ?? 0) + 1);
    const where = `${group} "${rows[i]?.Check ?? '?'}"`;
    if (!category) return problems.push(`${where}: no \`Category\` while other rows have one`);
    const at = CATEGORIES.indexOf(category);
    if (at === -1)
      return problems.push(
        `${where}: category "${category}" is not one of ${CATEGORIES.join(', ')}`,
      );
    if (at < last) problems.push(`${where}: category "${category}" out of order, or met again`);
    last = at;
  });
  for (const [category, count] of counts)
    if (FOLDED.has(category) && count < 2)
      problems.push(`${group}: a single "${category}" row goes under "Display"`);
}

function checkCriterionLinks(src, problems) {
  const links = (pattern) => new Map([...src.matchAll(pattern)].map(([url, id]) => [url, id]));
  for (const [url, slug] of links(UNDERSTANDING))
    if (!WCAG_SLUGS.has(slug)) problems.push(`link: ${url} is not a WCAG 2.2 success criterion`);
  for (const [url, number] of links(RGAA_ANCHOR))
    if (!CRITERIA.rgaa[number]) problems.push(`link: ${url} is not an RGAA criterion`);
}

// The reader finds the patterns at the same place on every element page: one
// `<ApgPattern>` under its own heading, right before "### Criteria".
function checkPatterns(path, src, problems) {
  const element = basename(path, '.md');
  const isElement = dirname(path) === join(docsRoot, 'elements');
  const count = (src.match(/<ApgPattern\b/g) ?? []).length;
  const panels = [...src.matchAll(APG_PATTERN)];

  if (!count) {
    if (isElement && !WITHOUT_PATTERN.has(element))
      problems.push(
        `pattern: no \`<ApgPattern>\` — name the APG pattern the element follows, or add "${element}" to WITHOUT_PATTERN (check-a11y-tables.mjs)`,
      );
    return;
  }
  if (WITHOUT_PATTERN.has(element))
    problems.push(`pattern: "${element}" is in WITHOUT_PATTERN and has an \`<ApgPattern>\``);
  if (count > 1) problems.push('pattern: more than one `<ApgPattern>` — put every pattern in one');
  if (panels.length !== count) problems.push('pattern: could not parse `<ApgPattern>`');

  for (const [panel, dataSrc] of panels) {
    let rows;
    try {
      rows = evaluateArray(dataSrc);
    } catch (error) {
      problems.push(`pattern: ${error.message}`);
      continue;
    }
    if (!rows.length) problems.push('pattern: `<ApgPattern>` holds no row');
    const heading = `### APG pattern${rows.length > 1 ? 's' : ''}`;
    if (!src.includes(`\n${heading}\n\n${panel}\n\n### Criteria\n`))
      problems.push(
        `pattern: \`<ApgPattern>\` goes under "${heading}", right before "### Criteria"`,
      );
    for (const { Pattern = '', Description = '', Difference } of rows) {
      const fail = (msg) => problems.push(`pattern "${Pattern.replace(REF, '$1')}": ${msg}`);
      const [, name, url] = Pattern.match(/^\[([^\]]+)\]\((\S+)\)$/) ?? [];
      const slug = url?.startsWith(APG_URL) ? url.slice(APG_URL.length).replace(/\/$/, '') : '';
      if (!APG_NAMES[slug]) fail(`\`Pattern\` is not a \`[Name](${APG_URL}…/)\` link`);
      else if (APG_NAMES[slug] !== name) fail(`the APG calls it "${APG_NAMES[slug]}"`);
      else if (!APG_PATTERN_ICONS[slug])
        fail(`no icon for "${slug}" — add one to apg-pattern-icons.js (docs components)`);
      if (!Description.trim()) fail('say in `Description` what in the element follows it');
      for (const [field, text] of Object.entries({ Description, Difference: Difference ?? '' })) {
        if (text.trim().endsWith('.')) fail(`\`${field}\` ends with a period`);
        if (NAMED_REFERENCE.test(withoutLinks(text)))
          fail(`\`${field}\` names a reference without linking it`);
      }
    }
  }
}

function checkPage(path) {
  const src = readFileSync(path, 'utf8');
  const problems = [];
  let legacy = 0;
  let rows = 0;

  const tables = [...src.matchAll(ACCESSIBILITY_TABLE)];
  const expected = (src.match(/<AccessibilityTable/g) ?? []).length;
  if (tables.length !== expected)
    problems.push(
      'table: could not parse — check quotes and the `:data` / `:rules` / `:references` order',
    );

  for (const [raw, dataSrc, rulesSrc, slotsSrc] of tables) {
    if (raw.includes('\\"')) problems.push('table: escaped `\\"` found — write `&quot;`');

    let table;
    try {
      table = readAccessibilityTable(dataSrc, rulesSrc, slotsSrc);
    } catch (error) {
      problems.push(`table: ${error.message}`);
      continue;
    }
    const { data, rules, slots } = table;

    for (const row of data) checkRow(row, 'data', slots, problems);
    for (const rule of rules) {
      if (typeof rule === 'string') legacy++;
      else checkRow(rule, 'rules', slots, problems);
    }
    checkCategories(data, 'data', problems);
    checkCategories(rules, 'rules', problems);
    rows += data.length + rules.length;

    const titles = (list) => list.filter((r) => r?.Check).map((r) => r.Check.toLowerCase());
    const dupes = titles(data).filter((t) => titles(rules).includes(t));
    for (const t of dupes) problems.push(`"${t}": same title in both groups`);
    for (const [name, slot] of slots)
      if (!slot.used) problems.push(`slot "#${name}" is not used by any row`);
  }

  checkPatterns(path, src, problems);
  checkCriterionLinks(src, problems);
  checkInheritance(path, problems);

  return { path: relative(docsRoot, path), problems, legacy, rows };
}

// Built in rows a child page states under another title, because the child
// overrides that behavior: { child: { 'parent title': 'child title' } }. Every
// other Built in row of the parent must appear on the child page as is, the
// element's name aside ("Title names the dialog" / "Title names the drawer").
const REPLACED = {
  'alert-dialog': {
    'Dialog role and name exposed': 'Alert dialog role and name exposed',
    'Focus moves into the dialog on open': 'Focus moves to the cancel action on open',
  },
};

// { child: parent }, by element directory name, read from the source: an
// element whose class extends another element's class.
function elementParents() {
  const dirOfClass = new Map();
  const extensions = [];
  for (const dir of existsSync(elementsRoot) ? readdirSync(elementsRoot) : []) {
    const file = join(elementsRoot, dir, `${dir}.ts`);
    if (!existsSync(file)) continue;
    const classes = readFileSync(file, 'utf8').matchAll(/^export class (\w+) extends (\w+)/gm);
    for (const [, name, parent] of classes) {
      dirOfClass.set(name, dir);
      extensions.push([dir, parent]);
    }
  }
  return new Map(
    extensions
      .filter(([dir, parent]) => dirOfClass.has(parent) && dirOfClass.get(parent) !== dir)
      .map(([dir, parent]) => [dir, dirOfClass.get(parent)]),
  );
}

const PARENTS = elementParents();

function builtInRows(path) {
  const src = readFileSync(path, 'utf8');
  return [...src.matchAll(ACCESSIBILITY_TABLE)].flatMap(([, dataSrc, rulesSrc, slotsSrc]) => {
    try {
      return readAccessibilityTable(dataSrc, rulesSrc, slotsSrc).data.filter((r) => r?.Check);
    } catch {
      return []; // reported by checkPage
    }
  });
}

// A child element inherits its parent's guarantees, so its page must state
// them too. Pages drift apart silently otherwise: a fix lands on dialog.md and
// drawer.md keeps the old list.
function checkInheritance(path, problems) {
  const child = basename(path, '.md');
  const parent = PARENTS.get(child);
  const parentPath = join(docsRoot, 'elements', `${parent}.md`);
  if (!parent || dirname(path) !== join(docsRoot, 'elements') || !existsSync(parentPath)) return;

  const noun = (name) => name.replaceAll('-', ' ');
  // "Title names the drawer" and "Title names the dialog" are the same row.
  const key = (title) =>
    title.toLowerCase().replaceAll(noun(child), '{element}').replaceAll(noun(parent), '{element}');

  const replaced = REPLACED[child] ?? {};
  const parentRows = builtInRows(parentPath);
  const childRows = builtInRows(path);
  const from = `inherited from ${parent}.md`;

  for (const title of Object.keys(replaced)) {
    if (!parentRows.some((row) => row.Check === title))
      problems.push(`REPLACED["${child}"]: ${parent}.md has no Built in row "${title}"`);
  }

  let last = -1;
  for (const row of parentRows) {
    const expected = replaced[row.Check] ?? row.Check;
    const at = childRows.findIndex((r) => key(r.Check) === key(expected));
    if (at === -1) {
      problems.push(
        `data "${expected}": ${from}, missing here — add the row, or declare its replacement in REPLACED (check-a11y-tables.mjs)`,
      );
      continue;
    }
    if (at < last) problems.push(`data "${childRows[at].Check}": ${from}, in a different order`);
    last = Math.max(last, at);
    if (!(row.Check in replaced) && (childRows[at].WCAG ?? '') !== (row.WCAG ?? ''))
      problems.push(`data "${childRows[at].Check}": ${from}, with different references`);
  }
}

const args = process.argv.slice(2);
const strict = args.includes('--strict');
const named = args.filter((a) => !a.startsWith('--'));
const results = (named.length ? named.map(resolvePage) : allPages()).map(checkPage);

let failed = 0;
for (const { path, problems, legacy, rows } of results) {
  const migrated = legacy === 0;
  const ok = migrated && problems.length === 0;
  if (!ok) failed++;

  if (named.length || strict) {
    console.log(`${ok ? '✓' : '✗'} ${path} — ${rows} rows`);
    if (legacy)
      console.log(`    ${legacy} plain-string rule(s): turn each into a { Check, … } row`);
    for (const p of problems) console.log(`    ${p}`);
  } else {
    const status = ok ? '✓ done   ' : migrated ? '✗ errors ' : '· to do  ';
    console.log(`${status} ${path}${problems.length ? ` (${problems.length} problems)` : ''}`);
  }
}

console.log(`\n${results.length - failed}/${results.length} pages pass`);
if ((named.length || strict) && failed) process.exit(1);
