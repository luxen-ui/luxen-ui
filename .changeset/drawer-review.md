---
'luxen-ui': minor
---

**Breaking:** `l-drawer`: a drawer against an edge casts the `--shadow` you set

It ignored the property before. It still casts no shadow by default: remove `--shadow` from a drawer without `inset` to keep it flat.

Also for `l-drawer`:

- `--size` now defaults to `20rem` instead of `320px`, so the drawer widens with a larger default font size.
- With `inset`, the drawer keeps its gap on every side of a small screen. It used to overflow a 320px wide one.
- On a right-to-left page, the drawer enters and leaves by its own edge, and rounds the corners on the page side.

For `l-dialog`, `l-drawer` and `l-alert-dialog`:

- The content no longer jumps while the panel closes, and the page scrolls again only once it is closed.
- A `cancel` or `close` event from the content, such as a dismissed file picker, is no longer taken for the dialog's own.
- Closing a dialog closes the ones open inside it, which stayed open out of sight and blocked the page.
- A dialog moved in the page while open is still modal, under the ones opened after it, and one reopened right after closing stays open.
