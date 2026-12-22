---
'luxen-ui': patch
---

`l-popover`: the arrow points at the trigger in right-to-left pages

When the panel moved from the left of its trigger to another side, because its `placement` changed or it ran out of room, the arrow was drawn away from the trigger in a page with `dir="rtl"`.
