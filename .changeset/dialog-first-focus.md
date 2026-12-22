---
'luxen-ui': patch
---

`l-dialog`, `l-drawer`: focus starts on the first control in every browser

Without an `autofocus` element, Firefox and Safari left the focus on the panel, which drew a ring around the whole dialog after a keyboard opening and cost one more Tab. The first focusable element, in the order displayed, now takes the focus everywhere, as it did in Chrome: the close button when there is one, so put `autofocus` on the first field of a form. The panel still takes the focus when it holds no control, and on a short viewport where it scrolls as a whole.
