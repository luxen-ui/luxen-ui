---
'luxen-ui': patch
---

`l-data-table`: with a height, the toolbar, rows and pager fit in it

The table used to overflow by the height of its toolbar and pager. The frame of a short table now stays around its rows instead of filling that height.

Content in the `loading` slot shows at full opacity, and the loading, empty, no-results and error messages no longer take the hover tint of a row.
