/**
 * Finds the buttons, links and summaries of a markup that hold an icon, or
 * nothing, and have no accessible name: a screen reader says only "button".
 *
 * A reading of the source, not of the accessibility tree: when in doubt (a
 * bound attribute, a slot, an element that may name itself) the control is
 * left alone. It reads HTML and Vue templates, not what a script writes.
 */

const CONTROLS = new Set(['button', 'a', 'summary']);

const VOID = new Set(['br', 'hr', 'img', 'input', 'link', 'meta', 'source', 'wbr']);

/**
 * Attributes that name the element they are on, static or bound (`:aria-label`).
 * `v-bind="…"` may hold any of them.
 */
const NAME = ['aria-label', 'aria-labelledby', 'title', 'v-bind'];

/** Elements with no name of their own, unless an attribute gives one. */
const SILENT =
  /^(?:span|div|i|b|em|strong|small|template|svg|g|path|circle|rect|line|polyline|polygon|img|br|l-icon|l-color-scheme-icon)$/;

/** A comment, a whole `<script>` or `<style>`, a tag, or text. */
const TOKEN =
  /<!--[\s\S]*?-->|<(?:script|style)(?=[\s>])[\s\S]*?<\/(?:script|style)\s*>|<(\/?)([a-zA-Z][\w-]*)((?:"[^"]*"|'[^']*'|[^>"'])*?)(\/?)>|([^<]+|<)/g;
const ATTRIBUTE = /([^\s=/"']+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g;

const BOUND = /^(?::|v-bind:)([^.]+)/;

/**
 * @returns {Map<string, string>} The attributes, a bound one under its plain
 *   name: `:aria-label.attr="x"` is `aria-label`. The short form `:aria-label`
 *   binds the variable of the same name.
 */
function readAttributes(source) {
  const attributes = new Map();
  for (const [, name, double, single, bare] of source.matchAll(ATTRIBUTE)) {
    const bound = BOUND.exec(name)?.[1];
    attributes.set(bound ?? name, double ?? single ?? bare ?? bound ?? '');
  }
  return attributes;
}

const has = (attributes, names) => names.some((name) => attributes.get(name)?.trim());

/** Out of the accessibility tree with all it holds. A condition (`:inert="!open"`) does not count. */
const isHidden = (attributes) =>
  attributes.get('aria-hidden') === 'true' || ['', 'true'].includes(attributes.get('inert'));

/** Whether a tag inside a control may give it a name. */
function namesItsParent(tag, attributes) {
  if (has(attributes, [...NAME, 'label', 'alt', 'v-html', 'v-text'])) return true;
  return !SILENT.test(tag);
}

/**
 * @param {string} html
 * @returns {{ index: number, tag: string }[]} Each control with no name, and where its tag starts.
 */
export function unnamedControls(html) {
  const found = [];
  /** The open elements, from the outermost one. */
  const stack = [];

  // Hidden content names nothing: the walk up stops there.
  const nameControls = () => {
    for (const element of stack.toReversed()) {
      if (element.hidden) return;
      element.named = true;
    }
  };

  const close = (element) => {
    if (element.control && !element.named) found.push({ index: element.index, tag: element.tag });
  };

  for (const match of html.matchAll(TOKEN)) {
    const [, slash, name, source, selfClosing, text] = match;
    if (text !== undefined) {
      if (text.replaceAll('&nbsp;', '').trim()) nameControls();
      continue;
    }
    if (!name) continue;
    const tag = name.toLowerCase();

    if (slash) {
      const at = stack.findLastIndex((element) => element.tag === tag);
      if (at !== -1) for (const element of stack.splice(at).toReversed()) close(element);
      continue;
    }

    const attributes = readAttributes(source);
    const hidden = isHidden(attributes);
    const reachable = !hidden && !stack.some((parent) => parent.hidden);
    if (!hidden && stack.length && namesItsParent(tag, attributes)) nameControls();
    const element = {
      tag,
      index: match.index,
      hidden,
      // An `<a>` with no `href` is a placeholder, not a link.
      control: reachable && CONTROLS.has(tag) && (tag !== 'a' || attributes.has('href')),
      named: has(attributes, [...NAME, 'v-html', 'v-text']),
    };
    if (selfClosing) close(element);
    else if (!VOID.has(tag)) stack.push(element);
  }
  for (const element of stack.toReversed()) close(element);

  return found.toSorted((a, b) => a.index - b.index);
}
