/*
 * A docs section can hold nothing but a figure (`## Anatomy` above a
 * `<QrCodeAnatomyFigure>`). The skill templates drop figures, which leaves the
 * heading empty, and any `#anatomy` link on the page pointing at nothing.
 */

const HEADING = /^(#{1,6})\s+(.*?)\s*#*\s*$/;
/** An opening or closing code fence: its character and length matter. */
const FENCE = /^ {0,3}(`{3,}|~{3,})/;

// VitePress's own slugify (vitepress/dist/node, `slugify`), so an anchor here
// is the one the docs site gives the heading.
// As string patterns: the formatter would turn escaped combining marks in a
// regex literal into invisible characters.
const COMBINING = new RegExp(String.raw`[\u0300-\u036F]`, 'g');
const CONTROL = /\p{Cc}/gu;
const SPECIAL = /[\s~`!@#$%^&*()\-_+=[\]{}|\\;:"'“”‘’<>,.?/]+/g;
const slugify = (text) =>
  text
    .normalize('NFKD')
    .replace(COMBINING, '')
    .replace(CONTROL, '')
    .replace(SPECIAL, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/^(\d)/, '_$1')
    .toLowerCase();

/** The text a heading renders, which VitePress slugifies: no inline markup. */
const plain = (text) =>
  text
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/<[^>]+>/g, '')
    .replace(/`/g, '');

/** Marks each line that belongs to a code block, its fences included. */
function codeLines(lines) {
  /** The opening fence, while inside a block. */
  let open = null;
  return lines.map((line) => {
    const fence = line.match(FENCE)?.[1];
    if (!open) {
      if (fence) open = fence;
      return Boolean(fence);
    }
    // Closed only by a bare fence of the same character, at least as long.
    const bare = fence && !line.trim().slice(fence.length).trim();
    if (bare && fence[0] === open[0] && fence.length >= open.length) open = null;
    return true;
  });
}

/**
 * Drops the headings with no content before the next heading of the same or a
 * higher level, and turns links to them into plain text. Lines inside code
 * blocks are never read as headings.
 *
 * @param {string} content - A transformed docs page, in Markdown.
 * @returns {string}
 */
export function dropEmptySections(content) {
  const lines = content.split('\n');
  const code = codeLines(lines);
  const headings = lines.map((line, i) => (code[i] ? null : line.match(HEADING)));

  // The anchor of each heading, top-down: VitePress suffixes a repeated one.
  const seen = new Map();
  const anchors = headings.map((heading) => {
    if (!heading) return null;
    const slug = slugify(plain(heading[2]));
    const count = seen.get(slug) ?? 0;
    seen.set(slug, count + 1);
    return count ? `${slug}-${count}` : slug;
  });

  // Bottom-up, so a section whose subsections all go is seen as empty too.
  const keep = lines.map(() => true);
  const dropped = new Set();
  /** Level of the next kept heading below; 0 when there is none. */
  let next = 0;
  let sawContent = false;
  for (let i = lines.length - 1; i >= 0; i--) {
    const heading = headings[i];
    if (!heading) {
      if (lines[i].trim()) sawContent = true;
      continue;
    }
    const level = heading[1].length;
    if (!sawContent && (next === 0 || next <= level)) {
      keep[i] = false;
      dropped.add(anchors[i]);
      continue;
    }
    next = level;
    sawContent = false;
  }

  let result = lines.filter((_, i) => keep[i]).join('\n');
  // The blank lines that surrounded a dropped heading.
  result = result
    .replace(/^\n+/, '')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/\n\n$/, '\n');
  return result.replace(/\[([^\]]+)\]\(#([\w-]+)\)/g, (link, text, anchor) =>
    dropped.has(anchor) ? text : link,
  );
}
