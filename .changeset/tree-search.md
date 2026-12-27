---
'luxen-ui': minor
---

`<l-tree>`: search the items with `query`

Only the matching items stay, with the branches that lead to them, opened. Case and accents don't count, and each word can be in the item or in a branch around it: `lyon floor 1` finds the first floors in Lyon. The text found is highlighted, `getMatches()` returns the items, and the branches the search opened close once it is emptied. With `selection="multiple"`, checking a branch during a search checks only the items it shows.
