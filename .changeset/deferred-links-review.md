---
'luxen-ui': patch
---

`deferred-links`: accented URLs work, and a refused value is reported

A URL with non-ASCII characters, such as `https://fr.wikipedia.org/wiki/Café`, is now revealed with these characters percent-encoded, as the browser would encode them. It used to be refused, and the link stayed on its `href`. `decodeSafeUrl()` from `luxen-ui/deferred-links/encoding` returns the encoded URL too.

When the value of `data-deferred-to` is malformed, or holds a URL that is not `http:`, `https:`, `mailto:`, `tel:` or relative, the link still keeps its `href`, and the console now shows a warning with the link, once per link.
