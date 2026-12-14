---
'luxen-ui': minor
---

New `<l-data-table>` (`luxen-ui/data-table`): records in a native table that looks like `.l-table`, with behaviour from TanStack Table (`@tanstack/table-core`, now a dependency). Give it `data` and `columns` (TanStack column definitions, with `align`, `rowHeader`, `hidden`, `pinned`, `width` and `filter` on `meta`) and it:

- sorts by a pressed header, or leaves the order to the server with `manual-sorting`;
- selects rows with checkboxes (`selection="single|multiple"`, select all, Shift ranges, `selectableRows`);
- filters columns from their header (`text`, `select` with value counts, number `range`) and searches every column (`with-search`);
- hides, reorders and pins columns, with a built-in column manager (`with-column-manager`) whose choices `persist-key` keeps in `localStorage`;
- expands sub-rows (`sub-rows-key`) or detail rows (`row-detail`);
- adds a totals row from the columns' `footer` (or `footer:<columnId>` slots);
- shows a page of rows with a pager (`page-size`) or a growing list (`pager="show-more"`), and `scrollToRow()` turns to a row, scrolls to it and marks it current;
- loads pages from a server with `dataSource`, which gets the sort, filters, search and page with an abort signal;
- shows placeholder rows while `loading`, and a message when empty or when nothing matches;
- stripes every other row with `--row-stripe-color`.

A framework puts its own components in cells with children named `slot="cell:<columnId>:<rowId>"`, rendered for `visibleRows` and refreshed on `rows-change`. State properties and the `sort-change`, `selection-change`, `filter-change`, `column-change`, `expand-change` and `page-change` events carry TanStack's state shapes; the TanStack instance is on `table`.
