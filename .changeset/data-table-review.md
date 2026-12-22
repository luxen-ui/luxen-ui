---
'luxen-ui': minor
---

`l-data-table`: keeps its page and expanded rows, and says when loading fails

**Behavior changes**

- Replacing `data` keeps the current page and, with `row-key`, the expanded rows. When the page no longer exists, the table turns to the last one and fires `page-change`.
- A new sort, filter or search goes back to the first page, with `dataSource` too, and always fires `page-change`.
- The search and the text filters ignore accents, and the search leaves hidden columns out. A match in a sub-row keeps its parent, opened.
- Text sorts in the order of the page's language: "Éric" comes before "Zoé".
- Sub-rows are indented by `1rem` per level. Set `--sub-row-indent: 0px` to line them up with their parent as before.
- Turning a page scrolls back to the top of the table.

**New**

- `error` slot, shown in place of the rows when `dataSource` rejects. By default, a message and a Try again button; the table used to say "No data".

**Fixes**

- The select-all checkbox is checked, no longer partly checked, once every row is selected.
- Grouped columns: both header rows stay in view while scrolling, `aria-sort` and `header:` slots apply once, to the right cell.
- The expand, filter and move icons show in forced-colors mode.
- A table that scrolls takes keyboard focus as a named region, and a focused control is no longer hidden under pinned columns.
- Screen readers hear the number of results, a load that lasts, a failed request, the level of a sub-row, and the row positions with `row-detail`.
