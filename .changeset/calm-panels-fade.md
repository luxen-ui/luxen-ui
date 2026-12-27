---
'luxen-ui': patch
---

`l-select`, `l-combobox`, `l-tree-select`: a search shows its first results

Typing a search used to leave the list scrolled to the chosen item, with the first results hidden above. It now goes back to the top. Emptying the search box of `l-select` and `l-tree-select` comes back to the chosen item.

The panel also fades out as it was: the search box stays above the list, the list keeps its width, and the results of a search stay until the panel is gone.
