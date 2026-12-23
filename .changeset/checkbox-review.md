---
'luxen-ui': minor
---

**Breaking:** `.l-checkbox`: a checked box prints, and its mark takes a color token

**What to change**

- `--checkmark` now gives the shape only: the colors of your SVG are ignored. Set the color with `--l-form-control-activated-content-color`.
- `--checkmark: none` no longer hides the checkmark, it fills the box: use `linear-gradient(transparent, transparent)`.
- If you changed `--l-form-control-activated-content-color` for the switch, the checkmark and the dash follow it too.
- In `luxen-ui/metadata`, `indeterminate` is no longer listed as an attribute: HTML has none, set the property from script. `name` and `value` are listed.

**New**

- **Light accent**: the checkmark and the dash can be dark, with `--l-form-control-activated-content-color`.
- **Check icon**: the checkmark is `--l-icon-check`, slightly thinner than before, and changes with it.
- **Column filters**: in `<l-data-table>`, the check of a picked value takes the same icon and color as the row checkboxes.

**Fixed**

- **Print**: a checked or partly checked box no longer prints empty.
- **Hover**: an invalid box keeps its red border, with a red halo, and a checked one its accent border. Both turned gray.
- **Size**: the box follows the size of the text around it on a page without a CSS reset, and in `<l-tree>` and `<l-data-table>`, where it grows from 16.7 to 17.5px at the default text size.
- **Forced colors**: the mark takes the system color made for the fill. It stayed white, hard to see in a dark theme.
