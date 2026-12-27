---
'luxen-ui': patch
---

`<l-tree>`: draw a single focus ring on a page that has one of its own

A page rule such as `:focus-visible { outline: … }` drew a second ring around the focused item, and around everything in it when it was an open branch. Only the ring of the row stays.
