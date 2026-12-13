---
'luxen-ui': minor
---

`deferred-links`: link obfuscation that keeps links accessible, via `data-deferred-to`

Import `luxen-ui/deferred-links` and move a link's URL, base64-encoded, from `href` to `data-deferred-to`, leaving `href="#"`. The URL stays out of the HTML until a person focuses, hovers, touches or activates the link. No element wraps the links: every link stays a real `<a href>` in its place, so the layout, keyboard access, screen readers, middle click and the context menu keep working. Links added later and links in an open shadow root are covered. Only `http:`, `https:`, `mailto:`, `tel:` and relative URLs are accepted; any other leaves the link on `href="#"`. A URL can also be encoded with the scheme of Cloudflare's Email Address Obfuscation (xor), which leaves no fixed text to search for; the encoding is detected from the value. `encode()` from `luxen-ui/deferred-links/encoding` produces both encodings.
