---
'luxen-ui': patch
---

Firefox fixes:

- `l-combobox` and `<l-select>` now list disabled options in Firefox. They were missing from the popup, and typing a disabled option's label in an `allow-custom` combobox committed it as custom text.
- `l-dropdown` now shows the focus ring on the first (or last) item when a menu opened from a mouse-focused trigger is entered with the arrow keys.
- `l-dialog`, `l-drawer` and `l-alert-dialog` scroll an `autofocus` control at the end of a long, scrolling panel into view in Firefox, instead of leaving it off screen.
- The `l-dialog` panel is no longer an extra Tab stop in Firefox.
