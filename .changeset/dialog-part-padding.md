---
'luxen-ui': minor
---

`<l-dialog>`, `<l-drawer>` and `<l-alert-dialog>`: set the padding of the header, the body and the footer one by one

`--header-padding`, `--body-padding` and `--footer-padding` take one to four lengths, as `padding` does. With `--body-padding: 0`, a list or a table in the body runs from edge to edge under a header that keeps its space, with no `::part()` rule. Unset, they follow `--padding` as before, and nothing moves.

On `<l-alert-dialog>`, `--footer-padding` had no effect until now.
