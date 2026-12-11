// Build-time loader for the Changelog pages: parses the Changesets-generated
// `packages/ui/CHANGELOG.md` into minor series → versions → entries, so the page
// can show one summary line per change and fold the rest away.
//
// Entry convention (see .claude/commands/commit.md): the first paragraph of a
// changeset is its summary, everything after the first blank line is detail.
// A summary that starts with `**Breaking:**` is flagged as a breaking change.

import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createMarkdownRenderer } from 'vitepress';

const changelogPath = fileURLToPath(new URL('../../../ui/CHANGELOG.md', import.meta.url));

const KINDS = { Major: 'feature', Minor: 'feature', Patch: 'fix' };
const KIND_ORDER = { breaking: 0, feature: 1, fix: 2 };
const BREAKING = /^\*\*Breaking:?\*\*:?\s*/;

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

/** First paragraph → summary, the rest → detail. */
export function splitEntry(lines) {
  const text = lines.join('\n').trim();
  const blank = text.search(/\n[ \t]*\n/);
  let summary = blank === -1 ? text : text.slice(0, blank);
  // A heading inside an entry would land in the page outline: make it bold text.
  const detail =
    blank === -1
      ? ''
      : text
          .slice(blank)
          .trim()
          .replace(/^#{1,6} +(.+)$/gm, '**$1**');
  const breaking = BREAKING.test(summary);
  summary = summary.replace(BREAKING, '').replace(/\s*\n\s*/g, ' ');
  return { summary, detail, breaking };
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

    const versions = parseChangelog(readFileSync(changelogPath, 'utf8')).map((v) => ({
      version: v.version,
      date: tagDate(v.version),
      entries: v.entries
        .map(({ kind, lines }) => {
          const { summary, detail, breaking } = splitEntry(lines);
          return {
            kind: breaking ? 'breaking' : kind,
            summary: md.renderInline(summary),
            detail: detail ? md.render(detail) : '',
          };
        })
        .toSorted((a, b) => KIND_ORDER[a.kind] - KIND_ORDER[b.kind]),
    }));

    // Group into minor series (0.28.0, 0.28.1… → 0.28), newest first.
    const series = [];
    for (const v of versions) {
      const name = v.version.split('.').slice(0, 2).join('.');
      let current = series.at(-1);
      if (current?.name !== name) {
        current = { name, versions: [] };
        series.push(current);
      }
      current.versions.push(v);
    }
    return series;
  },
};
