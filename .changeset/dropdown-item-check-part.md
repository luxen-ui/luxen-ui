---
'luxen-ui': minor
---

`l-dropdown-item`: the check mark is exposed as the `check` part

Style the check of a `type="checkbox"` or `type="radio"` item with `::part(check)`, and the checked one with `[checked]::part(check)`. An unchecked item keeps the part, hidden, so labels stay aligned. `l-data-table` uses it to show a checkbox beside each value of a select filter.
