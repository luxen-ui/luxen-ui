---
'luxen-ui': patch
---

`l-dialog`, `l-drawer`: no focus ring around the panel after a tap or a click

`l-dialog`, `l-drawer` and `l-alert-dialog` no longer draw a focus ring around the whole panel when they are opened with a tap or a click. Safari put one there on every opening on a phone. The ring stays when the dialog is opened from the keyboard, a shortcut pressed anywhere in the page included, and comes back on the first key press after a pointer opening.
