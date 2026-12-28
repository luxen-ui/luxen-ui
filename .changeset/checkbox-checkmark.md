---
'luxen-ui': minor
---

**Breaking:** checkboxes: a larger, bolder checkmark, sharp on a 1x screen

- The checkmark and the dash of `indeterminate` have a 2px line beside 14px text, instead of a line under 1px that a 1x screen blurred. `l-tree-item`, `l-tag` and `l-data-table` follow.
- The box of a checkbox, a radio and a switch is a whole number of pixels: 18px beside 14px text, instead of 17.5px. Beside 16px text it stays at 20px.
- New token `--l-form-control-checkmark-icon`, the default of `--checkmark-icon`. `--l-icon-check` no longer changes the checkmark of a checkbox, only the check of menu items and selected options. Set the new token as well.
- The shape given to `--checkmark-icon` now fills the box, where it took 75% of it. Leave a margin around the shape in your SVG.
