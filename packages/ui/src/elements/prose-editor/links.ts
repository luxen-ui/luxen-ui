import type { JSONContent } from '@tiptap/core';

/** Schemes a link may use. Anything else (`javascript:`, `data:`…) is refused. */
const SAFE_SCHEMES = new Set([
  'http:',
  'https:',
  'ftp:',
  'ftps:',
  'mailto:',
  'tel:',
  'callto:',
  'sms:',
  'cid:',
  'xmpp:',
]);

/**
 * Whether a link can be followed safely. Read by the URL parser, as the browser
 * will: it drops the tabs and line breaks that hide `java\nscript:`. A relative
 * address takes the scheme of the base.
 */
export function isSafeHref(href: string): boolean {
  try {
    return SAFE_SCHEMES.has(new URL(href, 'https://relative.invalid').protocol);
  } catch {
    return false;
  }
}

/**
 * The address a person typed, as an `href`: `example.com` gets `https://`, an
 * email `mailto:`; a scheme or a relative address (`/pricing`, `#faq`) is kept.
 */
export function normalizeHref(input: string): string {
  const text = input.trim();
  if (/^[/#?.]/.test(text)) return text;
  if (/^[^\s@/:]+@[^\s@/:]+\.[^\s@/:]+$/.test(text)) return `mailto:${text}`;
  // `localhost:3000` is a host and its port, `tel:0123` a scheme and its number.
  const isHostAndPort =
    /^[^\s/:]+:\d+(?:[/?#]|$)/.test(text) && !/^(?:tel|sms|callto):/i.test(text);
  if (/^[a-z][a-z0-9+.-]*:/i.test(text) && !isHostAndPort) return text;
  return `https://${text}`;
}

/** A copy of the content without its unsafe links; their text stays. */
export function withoutUnsafeLinks(node: JSONContent): JSONContent {
  const copy = { ...node };
  if (Array.isArray(node.marks)) {
    copy.marks = node.marks.filter(
      (mark) => mark.type !== 'link' || isSafeHref(String(mark.attrs?.href ?? '')),
    );
  }
  if (Array.isArray(node.content)) copy.content = node.content.map(withoutUnsafeLinks);
  return copy;
}
