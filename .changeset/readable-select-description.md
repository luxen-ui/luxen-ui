---
'luxen-ui': patch
---

The description line of a rich option in `<select class="l-select">`, `<l-select>` and `<l-combobox>` is now readable: it uses the secondary text color instead of the tertiary one (at least 4.5:1 against the row, hovered or not, in light and dark mode) at the `--l-text-xs` size (12px by default). Two new CSS custom properties, `--description-color` and `--description-font-size`, retune it from the element or any ancestor.
