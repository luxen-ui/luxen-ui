/*
 * A docs section can hold nothing but a figure (`## Anatomy` above a
 * `<QrCodeAnatomyFigure>`). The skill templates drop figures, which leaves the
 * heading empty, and any `#anatomy` link on the page pointing at nothing.
 */

const HEADING = /^(#{1,6})\s+(.*?)\s*#*\s*$/;
const FENCE = /^\s*(```|~~~)/;

/**
 * The anchor VitePress gives a heading: lower case, punctuation dropped,
 * spaces as hyphens.
 *
 * @param {string} text
 */
const slug = (text) =>
  text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .trim()
    .replace(/\s+/g, '-');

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
  const dropped = new Set();

  let fenced = false;
  const fence = lines.map((line) => {
    if (FENCE.test(line)) {
      fenced = !fenced;
      return true;
    }
    return fenced;
  });

  // Bottom-up, so a section whose subsections all go is seen as empty too.
  const keep = lines.map(() => true);
  /** Level of the next kept heading below; 0 when there is none. */
  let next = 0;
  let sawContent = false;
  for (let i = lines.length - 1; i >= 0; i--) {
    const heading = fence[i] ? null : lines[i].match(HEADING);
    if (!heading) {
      if (lines[i].trim()) sawContent = true;
      continue;
    }
    const level = heading[1].length;
    const empty = !sawContent && (next === 0 || next <= level);
    if (empty) {
      keep[i] = false;
      dropped.add(slug(heading[2]));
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
  for (const anchor of dropped) {
    result = result.replaceAll(new RegExp(`\\[([^\\]]+)\\]\\(#${anchor}\\)`, 'g'), '$1');
  }
  return result;
}
