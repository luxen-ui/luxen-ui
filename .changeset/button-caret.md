---
'luxen-ui': minor
---

`.l-button` draws a caret with `data-with-caret`

Add `data-with-caret` to a button that opens a menu or a popover: it draws the system chevron after the label, in the label color, with no `<l-icon>` to add. The chevron turns while the button has `aria-expanded="true"`, which `l-dropdown` and `l-popover` set on their trigger (any other toggle sets it itself), and it turns without animation when reduced motion is requested. It takes the label color, slightly muted, or `--caret-color` to change it; in forced colors it takes the label's system color, grayed out with a disabled trigger. It hides while the button has `aria-busy="true"`, keeping the button's width, and a `data-icon-only` button holding an icon widens to fit it. It follows `--l-icon-chevron-down`; set `--caret-icon` on a button to swap that chevron, or on an ancestor to swap every caret inside.

The native `.l-select` now reads `--caret-icon` the same way: set on an ancestor, it re-skins the select chevrons inside too, not only when set on the select itself.
