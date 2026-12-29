/**
 * Reads an example back from its page: the blocks of the Code that follows its
 * preview, and the heading above it.
 */

// The script of an example is a function its page calls once the example is
// mounted. The playground has no such page: this line calls it, below the script.
const CALLS = {
  actionMenu: "actionMenu(document.querySelector('l-dropdown'));",
  commandPalette: "commandPalette(document.querySelector('l-dialog'));",
  comparePeriods: "comparePeriods(document.querySelector('.period-comparison'));",
  fileMenu: "fileMenu(document.querySelector('l-dropdown'));",
  fullscreen:
    "fullscreen(document.querySelector('l-carousel'), document.querySelector('l-dialog'));",
  pinMenu: "pinMenu(document.querySelector('l-dropdown'));",
  renameProject: "renameProject(document.querySelector('l-popover'));",
  searchTree: "searchTree(document.querySelector('.tree-search'));",
  selection: "selection(document.querySelector('l-dialog'));",
  shortcutMenu: "shortcutMenu(document.querySelector('l-dropdown'));",
  showPercent: "showPercent(document.querySelector('l-slider'));",
  showPopover: "showPopover(document.querySelector('l-popover'));",
  showPrices: "showPrices(document.querySelector('.price-filter'));",
  showSubmission: "showSubmission(document.querySelector('form'));",
  useFaces: "useFaces(document.querySelector('l-rating'));",
  withDays: "withDays(document.querySelector('l-period-picker'));",
};

/** Adds its call to an example's script. */
export function runnable(js) {
  const name = js.match(/^export function (\w+)/m)?.[1];
  const call = name && Object.hasOwn(CALLS, name) ? CALLS[name] : '';
  return call ? `${js.trimEnd()}\n\n${call}\n` : js;
}

function headingAbove(element) {
  for (let node = element.previousElementSibling; node; node = node.previousElementSibling) {
    if (/^H[2-6]$/.test(node.tagName)) return node;
  }
  return null;
}

/** The words of a heading, without its anchor link or its badge. */
const headingText = (heading) =>
  [...(heading?.childNodes ?? [])]
    .filter((node) => !node.matches?.('a, .VPBadge, [class*="badge"], l-badge'))
    .map((node) => node.textContent)
    .join('')
    .replaceAll('\u200B', '')
    .trim();

/**
 * @param {Element} preview The example's preview.
 * @param {string} path The path of its page.
 * @returns {import('../../lib/playground-link.js').PlaygroundState | null}
 *   `null` for an example with no HTML to edit, such as a demo in Vue.
 */
export function readExample(preview, path) {
  const code = preview.nextElementSibling?.nextElementSibling;
  if (!code?.matches('details')) return null;
  const read = (language) => code.querySelector(`.language-${language} code`)?.textContent ?? '';
  const html = read('html');
  if (!html) return null;
  // A script under another title ("Router") is a piece of an app, not of the example.
  const hasScript = code.querySelector('[data-title="JS"]');
  const heading = headingAbove(preview);
  return {
    html,
    css: read('css'),
    js: hasScript ? runnable(read('js')) : '',
    title: headingText(heading),
    page: headingText(document.querySelector('.vp-doc h1')),
    from: path + (heading?.id ? `#${heading.id}` : ''),
  };
}
