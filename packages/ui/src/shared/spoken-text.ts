/** Elements whose text is never read. */
const SKIPPED = new Set(['SCRIPT', 'STYLE', 'TEMPLATE']);

/** Attributes that change which text counts: watch them along with the text. */
export const SPOKEN_TEXT_ATTRIBUTES = ['hidden', 'aria-hidden'];

/**
 * The text of `root` as a screen reader gets it: without `<script>`, `<style>`
 * and `<template>`, nor what is `hidden` or `aria-hidden="true"`. Spaces are
 * collapsed.
 *
 * `exclude` leaves out one more element. `separator` goes between two text
 * nodes: a space keeps the words of two blocks apart (`<p>…</p><p>…</p>`).
 */
export function spokenText(
  root: Node,
  { exclude, separator = '' }: { exclude?: Element; separator?: string } = {},
): string {
  const walker = document.createTreeWalker(
    root,
    NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT,
    (node) =>
      node instanceof Element &&
      (node === exclude ||
        SKIPPED.has(node.tagName) ||
        node.hasAttribute('hidden') ||
        node.getAttribute('aria-hidden') === 'true')
        ? NodeFilter.FILTER_REJECT
        : NodeFilter.FILTER_ACCEPT,
  );
  const parts: string[] = [];
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (node.nodeType === Node.TEXT_NODE) parts.push(node.nodeValue ?? '');
  }
  return parts.join(separator).replace(/\s+/g, ' ').trim();
}
