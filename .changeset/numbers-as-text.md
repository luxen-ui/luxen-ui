---
'luxen-ui': patch
---

`l-slider`, `l-tooltip`: numbers written as text in a Vue template are read

Vue hands `value="40"` to a custom element as text, not as a number.

- `<l-slider value="40">` created by Vue started at 0. `min`, `max` and `step` were ignored in the same way.
- A tooltip with `distance="8"` and `placement="left"` or `"right"` opened on top of its trigger instead.
