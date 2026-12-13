#!/usr/bin/env node
// Fails when a docs HTML example has a tag broken mid-way by the formatter:
//
//   <a
//     href="#"
//     >Leather tote</a
//   >
//
// oxfmt never adds whitespace next to text (it could render), so when a tag
// with one attribute per line is written with its text on the same line, the
// only place left to break is inside the tags. The docs Code block then shows
// `>Leather tote</a` and a lone `>`. The fix is to write the text on its own
// line, which the formatter keeps (packages/docs/AGENTS.md).
//
// Checked: the example files (`.vitepress/examples/**/*.html`) and the ```html
// blocks of the docs pages (`**/*.md`), which oxfmt formats the same way.
//
//   node packages/ui/scripts/check-docs-examples.mjs           → every example and page (run by `build`)
//   node packages/ui/scripts/check-docs-examples.mjs <file>…   → these files, others ignored (run by `vp staged`)

import { readFileSync, readdirSync } from 'node:fs';
import { basename, dirname, isAbsolute, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const docsRoot = join(repoRoot, 'packages/docs');
const examplesRoot = join(docsRoot, '.vitepress/examples');

// Agent guidance, not docs pages: packages/docs/AGENTS.md shows the broken
// shape on purpose, as the "Bad" example.
const SKIPPED_PAGES = new Set(['AGENTS.md', 'CLAUDE.md']);
const SKIPPED_DIRS = new Set(['node_modules', '.vitepress', 'public']);

// A line that ends on a closing tag whose `>` was pushed to the next line.
const BROKEN_CLOSING_TAG = /<\/[a-z][\w-]*\s*$/i;
const HTML_FENCE_OPEN = /^\s*```html\b/;
const FENCE_CLOSE = /^\s*```\s*$/;

/** True when `file` is inside `dir`, whatever the platform's path separator. */
function isInside(file, dir) {
  const path = relative(dir, file);
  return path !== '' && !path.startsWith('..') && !isAbsolute(path);
}

function isExample(file) {
  return isInside(file, examplesRoot) && file.endsWith('.html');
}

function isPage(file) {
  if (!isInside(file, docsRoot) || !file.endsWith('.md')) return false;
  const [top] = relative(docsRoot, file).split(/[\\/]/);
  return !SKIPPED_DIRS.has(top) && !SKIPPED_PAGES.has(basename(file));
}

function listFiles(dir, keep) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === 'node_modules' ? [] : listFiles(path, keep);
    return keep(path) ? [path] : [];
  });
}

/** Line numbers (1-based) of the lines to check: all of an example, the ```html blocks of a page. */
function* htmlLines(file, lines) {
  if (isExample(file)) {
    for (let i = 0; i < lines.length; i++) yield i;
    return;
  }
  let inHtml = false;
  for (let i = 0; i < lines.length; i++) {
    if (!inHtml && HTML_FENCE_OPEN.test(lines[i])) inHtml = true;
    else if (inHtml && FENCE_CLOSE.test(lines[i])) inHtml = false;
    else if (inHtml) yield i;
  }
}

const args = process.argv.slice(2).map((file) => resolve(file));
const files = args.length
  ? args.filter((file) => isExample(file) || isPage(file))
  : [...listFiles(examplesRoot, isExample), ...listFiles(docsRoot, isPage)];

const problems = [];
for (const file of files) {
  const lines = readFileSync(file, 'utf8').split('\n');
  for (const i of htmlLines(file, lines)) {
    if (BROKEN_CLOSING_TAG.test(lines[i])) {
      problems.push(`${relative(repoRoot, file)}:${i + 1}  ${lines[i].trim()}`);
    }
  }
}

if (problems.length) {
  console.error(
    [
      `Docs examples: ${problems.length} tag(s) broken mid-way by the formatter.`,
      '',
      ...problems.map((problem) => `  ${problem}`),
      '',
      'When the tag holds its own text, write the text on its own line,',
      'between the opening and the closing tag:',
      '',
      '  <a',
      '    href="#"',
      '  >',
      '    Leather tote',
      '  </a>',
      '',
      'When the tag sits inside a sentence, keep the sentence as is and shorten',
      'the tag instead (drop or move its attributes, or rephrase): a line break',
      'there renders as a space, e.g. "( data-delay )".',
      '',
      'See "Put an element\'s text on its own line" in packages/docs/AGENTS.md.',
    ].join('\n'),
  );
  process.exit(1);
}
