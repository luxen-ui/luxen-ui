---
'luxen-ui': patch
---

`l-dialog`, `l-drawer`, `l-alert-dialog`: the closing is animated in Firefox and Safari

The panel disappeared at once there, and only Chrome played `--hide-duration`. It now fades or slides out in every browser, with its backdrop. The focus still returns to the trigger and the page is usable right away, without waiting for the end of the animation.
