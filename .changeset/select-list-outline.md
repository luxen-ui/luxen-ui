---
'luxen-ui': patch
---

`l-select`: the open list no longer shows the browser's blue outline

Without a search box, the list takes the focus when it opens, and the browser drew its own outline around the whole panel, sometimes after a click too. The active option already shows where the focus is. The outline stays for a keyboard user when no option can be active, in an empty list for example.
