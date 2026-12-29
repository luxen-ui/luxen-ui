---
'luxen-ui': patch
---

`l-popover`: an `autofocus` field at the end of a long panel is scrolled into view

When the content is taller than the window, the panel scrolls. Opened by a click, it gave the focus to its `autofocus` field but stayed at the top, so the field was out of view. It now opens on that field.
