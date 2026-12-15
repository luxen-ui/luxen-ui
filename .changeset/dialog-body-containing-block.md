---
'luxen-ui': patch
---

`l-dialog`, `l-drawer`: positioned body content no longer scrolls the whole panel

In `l-dialog`, `l-drawer` and `l-alert-dialog`, the body is now the containing block of anything absolutely positioned inside it, such as a visually hidden label (`.l-visually-hidden`, `.sr-only`) or a badge. Before, that content was placed against the panel itself. Far down a long body, it stretched the panel's own scroll area: the whole panel scrolled along with the body (two scrollbars), and on open, focus and a focus ring landed on the whole panel instead of where the browser puts it.

An element in the body that is positioned with `top`, `right`, `bottom` or `left` is now placed against the body, not the panel.

The body scrolls, so it now also clips that content. An absolutely positioned overlay (a hand-rolled dropdown, an autocomplete listbox) no longer paints over the footer: it is cut at the body's edge, and the body scrolls to reach the rest. Content that sticks out of the body's end, such as a badge at a negative `bottom`, makes the body scroll too. Open overlays in the top layer instead (`popover`, or a `<dialog>`), or with `position: fixed`.
