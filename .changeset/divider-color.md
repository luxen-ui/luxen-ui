---
'luxen-ui': patch
---

`--l-color-divider`: lines between contents are easier to see in light mode

The line is a little darker in light mode: 1.35:1 on white instead of 1.24:1, and still lighter than the border of a card. Dark mode does not change.

It is the line of `<l-divider>`, the one between the rows of `.l-table` and `<l-data-table>`, the outline of the enclosed tabs, of the pill `<l-number-input>` and of the `<l-period-picker>` summary, and the toolbar line of `<l-prose-editor>`. Lines inside a menu keep their own color, `--l-popover-divider-color`.

To keep the former color, set `--l-color-divider: light-dark(var(--l-color-gray-200), var(--l-color-gray-700))`.
