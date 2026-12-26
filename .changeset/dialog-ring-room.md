---
'luxen-ui': patch
---

`l-dialog`, `l-drawer`: the focus ring of the first and last control is no longer cut

The body keeps 4px free above and below its content, taken from the space of the header and the footer: the content does not move. If you set the padding of `::part(header)` or `::part(footer)` yourself, the space beside the body grows by 4px.
