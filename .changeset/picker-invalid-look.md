---
'luxen-ui': patch
---

`l-select`, `l-combobox`, `l-period-picker`: an invalid field turns red

- `l-combobox` and `l-period-picker` take the red border and pale red background of the other fields once a form has refused them. They kept a neutral border.
- An error the page finds, such as a server check, turns `l-combobox` and `l-period-picker` red too: set `invalid` on the `l-form-field`, or `aria-invalid="true"` on the picker.
