---
'luxen-ui': minor
---

**Breaking:** `.l-table`: a rounded border and a filled header; row rules move to `--divider-color`

The table now draws a 1px `--l-color-border` border with `--l-radius-lg` corners, and its header row takes a soft neutral fill. A sort button shows a tint under the pointer and presses in on click (no scale with reduced motion); its padding is taken back by a negative margin, so column titles stay flush with the cells.

`--border-color` now names the border around the table and the rule under the header, as it does on other Luxen elements. The rules between rows, which it used to color, take the new `--divider-color`. To migrate, rename `--border-color` to `--divider-color` wherever you set it on a table.

A body row under the pointer takes a tint, as in `<l-data-table>`. Set `--row-stripe-color` to tint every other row; hidden rows are left out of the count.

New CSS custom properties: `--divider-color`, `--border-radius`, `--header-background-color`, `--header-color`, `--row-hover-color` and `--row-stripe-color`. `--background-color` now paints the rows only; the header no longer repeats it. For the previous look without a border, set `--border-color: transparent`, `--border-radius: 0` and `--header-background-color: var(--l-color-surface)`.

Set them on the table itself. A value set on an ancestor no longer reaches it, so a table inside an element that sets the same names for itself (a bordered disclosure) keeps its look, and the table's values no longer reach the content of its cells: a badge in a cell keeps its own border.
