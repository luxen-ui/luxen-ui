---
'luxen-ui': patch
---

`.l-button`: a lighter hover on secondary buttons, and icon-only buttons aligned with the others

- The hover fill of a secondary button is halfway between its resting and its clicked fill. It was the clicked fill, so a hovered toggle button looked pressed. With your own `--background-color` and `--background-color-active`, the hover follows them unless you set `--background-color-hover`.
- In a line of text, buttons are centered on each other: an icon-only button sat about 5px higher than the text button beside it.
