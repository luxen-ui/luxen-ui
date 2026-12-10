---
'luxen-ui': patch
---

`l-dialog`, `l-drawer` and `l-alert-dialog` accessibility fixes:

- When the body overflows, keyboard users can now Tab to it and scroll it with the arrow and Page keys, even when it holds no link or field. A screen reader announces it as a region named after the dialog, and its focus ring is the Luxen focus ring, drawn inside the edges so the panel no longer clips it.
- The header and footer rows are no longer announced as the page's `banner` and `contentinfo` landmarks.
- On a short viewport (a phone in landscape, a window zoomed to 400%), the header and footer are no longer pinned: the whole panel scrolls on nearly the full height, instead of leaving the body a slit a line or two tall. `l-dialog` and `l-drawer` open at the top of their content; `l-alert-dialog` still opens on its cancel action.
- A panel that takes focus itself now shows the Luxen focus ring instead of the browser's default one.
- The `title` attribute no longer shows as a native browser tooltip when the pointer rests on the panel or the backdrop.

If you wrap footer actions in `<menu slot="footer">` without `<li>` items, screen readers announce an empty list: give each button `slot="footer"` instead, as the docs examples now do.
