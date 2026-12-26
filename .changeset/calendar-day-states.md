---
'luxen-ui': minor
---

`l-calendar`: style days by a state of your own

A calendar that is read before it is clicked can now show which days have data, which have none, which are full. Assign a `dayState` function: it receives a date and returns the name of a CSS part and a label, `{ part: 'gap', label: 'no reading' }`. Style the day with `l-calendar::part(gap)`; screen readers hear the label after the date. A selected day keeps its own fill.

- The days have CSS parts: `day`, and `day-marked`, `day-selected`, `day-in-range`, `day-today`, `day-disabled` and `day-outside`.
- `--mark-size` sets the diameter of the dot of a marked day.
