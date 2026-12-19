---
'luxen-ui': minor
---

`.l-input`: the date picker icon is the new `--l-icon-calendar` system icon token

The picker button of a native date input (`.l-input`, or a bare `<input type="date">` in `<l-form-field>` or `<l-input-group>`) now draws `--l-icon-calendar`, like the other system icons: set it once on `:root` to re-skin every date picker. `--calendar-icon` on the input still overrides it for one field.
