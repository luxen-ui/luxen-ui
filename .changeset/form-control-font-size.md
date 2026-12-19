---
'luxen-ui': minor
---

Form fields share one text size, `--l-form-control-font-size`: 14px, 16px on touch

Form fields now set their text at `--l-form-control-font-size`: 14px, the size of a button label, so a field and a button on one row match, and 16px on a touch screen, where iOS Safari would otherwise zoom into a smaller field. Covers `.l-input`, `l-input-group`, `.l-textarea`, the native `.l-select`, `l-select`, `l-combobox`, `l-number-input`, `l-file-input`, the search and filter fields of `l-data-table` and the input behind `l-otp-input`. Fields used to take the page's text size: set the token on `:root` to bring that back.
