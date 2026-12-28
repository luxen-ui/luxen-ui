---
'luxen-ui': minor
---

`l-data-table`: style a row from its data with `rowPart`

Set `rowPart` to a function that returns a name for the row, such as `low-stock`, then style it with `::part(cell low-stock)`. The row and each of its cells take the name, pinned cells included. Several names are split by spaces.
