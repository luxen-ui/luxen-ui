// Build-time loader for the Changelog pages: parses the Changesets-generated
// `packages/ui/CHANGELOG.md` into minor series → versions → entries, so the page
// can show one summary line per change and fold the rest away.
//
// Entry convention (see .claude/commands/commit.md): the first paragraph of a
// changeset is its summary, everything after the first blank line is detail.
// A summary that starts with `**Breaking:**` is flagged as a breaking change.
//
// Import the data from the page (`import { data } from …`), never from a
// component: the theme registers every component eagerly, so a component
// import would ship the whole changelog in the bundle of every docs page.

import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createMarkdownRenderer } from 'vitepress';

const changelogPath = fileURLToPath(new URL('../../../../../ui/CHANGELOG.md', import.meta.url));

/** Minor series shown on the Changelog page; older ones go to the archive page. */
export const RECENT_SERIES = 5;

const KINDS = { Major: 'breaking', Minor: 'feature', Patch: 'fix' };
const KIND_ORDER = { breaking: 0, feature: 1, fix: 2 };
const BREAKING = /^\*\*Breaking:?\*\*:?\s*/;
const FENCE = /^\s*(```|~~~)/;
// A line that ends the summary even without a blank line before it.
const BLOCK_START = /^\s*([-*+] |\d+[.)] |```|~~~|#{1,6} )/;

/** Release date from the `v<version>` git tag; null when the tag is not fetched. */
function tagDate(version) {
  try {
    return execFileSync('git', ['log', '-1', '--format=%cs', `refs/tags/v${version}`], {
      cwd: fileURLToPath(new URL('.', import.meta.url)),
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
  } catch {
    return null;
  }
}

/** Splits CHANGELOG.md into versions, each with its raw entries. */
export function parseChangelog(source) {
  const versions = [];
  let version = null;
  let kind = 'fix';
  let entry = null;

  const closeEntry = () => {
    if (entry && version) version.entries.push(entry);
    entry = null;
  };

  for (const line of source.split('\n')) {
    const versionHeading = /^## (\d+\.\d+\.\d+)\s*$/.exec(line);
    if (versionHeading) {
      closeEntry();
      version = { version: versionHeading[1], entries: [] };
      versions.push(version);
      continue;
    }
    const kindHeading = /^### (Major|Minor|Patch) Changes\s*$/.exec(line);
    if (kindHeading) {
      closeEntry();
      kind = KINDS[kindHeading[1]];
      continue;
    }
    const entryStart = /^- (?:[0-9a-f]{7,40}: )?(.*)$/.exec(line);
    if (entryStart && version) {
      closeEntry();
      entry = { kind, lines: [entryStart[1]] };
      continue;
    }
    if (entry && (line.startsWith('  ') || line.trim() === '')) {
      entry.lines.push(line.replace(/^ {2}/, ''));
      continue;
    }
    closeEntry();
  }
  closeEntry();
  return versions;
}

/** Turns headings outside code fences into bold text, so they stay out of the page outline. */
function demoteHeadings(markdown) {
  let inFence = false;
  return markdown
    .split('\n')
    .map((line) => {
      if (FENCE.test(line)) {
        inFence = !inFence;
        return line;
      }
      return inFence ? line : line.replace(/^#{1,6} +(.+)$/, '**$1**');
    })
    .join('\n');
}

/** First paragraph → summary, the rest → detail. */
export function splitEntry(lines) {
  const all = lines.join('\n').trim().split('\n');
  const end = all.findIndex((line, i) => i > 0 && (line.trim() === '' || BLOCK_START.test(line)));
  const head = end === -1 ? all : all.slice(0, end);
  const detail = end === -1 ? '' : demoteHeadings(all.slice(end).join('\n').trim());
  let summary = head.map((line) => line.trim()).join(' ');
  const breaking = BREAKING.test(summary);
  summary = summary.replace(BREAKING, '');
  return { summary, detail, breaking };
}

/** Versions grouped into minor series (0.28.0, 0.28.1… → 0.28), newest first. */
function readSeries() {
  const series = [];
  for (const v of parseChangelog(readFileSync(changelogPath, 'utf8'))) {
    const name = v.version.split('.').slice(0, 2).join('.');
    let current = series.at(-1);
    if (current?.name !== name) {
      current = { name, versions: [] };
      series.push(current);
    }
    current.versions.push({
      version: v.version,
      entries: v.entries
        .map(({ kind, lines }) => {
          const { summary, detail, breaking } = splitEntry(lines);
          return { kind: breaking ? 'breaking' : kind, summary, detail };
        })
        .toSorted((a, b) => KIND_ORDER[a.kind] - KIND_ORDER[b.kind]),
    });
  }
  return series;
}

/**
 * The text of one changelog page as markdown, for the local search index: the
 * page renders it from a component, which the index never sees. The headings
 * slugify to the ids the component gives them, so results land on them.
 */
export function changelogSearchMarkdown(range) {
  const series = readSeries();
  const shown = range === 'archive' ? series.slice(RECENT_SERIES) : series.slice(0, RECENT_SERIES);
  return shown
    .map((s) =>
      [
        `## ${s.name}`,
        ...s.versions.map((v) =>
          [`### ${v.version}`, ...v.entries.map((e) => `${e.summary}\n\n${e.detail}`)].join('\n\n'),
        ),
      ].join('\n\n'),
    )
    .join('\n\n');
}

export default {
  watch: [changelogPath],
  async load() {
    const config = globalThis.VITEPRESS_CONFIG;
    const md = await createMarkdownRenderer(
      config.srcDir,
      config.markdown,
      config.site.base,
      config.logger,
    );
    return readSeries().map((s) => ({
      name: s.name,
      versions: s.versions.map((v) => ({
        version: v.version,
        date: tagDate(v.version),
        entries: v.entries.map((e) => ({
          kind: e.kind,
          summary: md.renderInline(e.summary),
          detail: e.detail ? md.render(e.detail) : '',
        })),
      })),
    }));
  },
};
