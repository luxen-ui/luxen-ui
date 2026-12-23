---
'luxen-ui': minor
---

**Breaking:** `<l-tooltip>`: placed by the browser, with CSS anchor positioning

The tooltip no longer loads Floating UI: about 5 kB less (gzip) on a page that uses no other floating element. Its placement, its flip and its attributes are the same.

**What to change**

- `::part(arrow)` is no longer a square rotated by 45°, nor a child of `::part(body)`: style the arrow with `--arrow-size`, `--background-color` and `--border-color`.

**New**

- **`--border-color`**: a 1px border around the bubble and its arrow, for a tooltip with a light background. None by default.
- **`--l-tooltip-border-color`**: the same border for every tooltip and for the value bubble of `<l-slider>`, next to `--l-tooltip-background-color`. Transparent by default.

**Changed**

- **Arrow**: its tip is rounded, and it meets the bubble in a curve.

**Fixed**

- **Narrow screens**: a tooltip with `placement="left"` or `"right"` and no room on either side shows above or below its trigger, instead of being cut off by the edge of the screen.
- **Translucent `--background-color`**: the half of the arrow under the bubble no longer shows through it.
- **`<l-kbd>` in a tooltip**: the key takes the text color of the bubble, with an outline, instead of the colors of the page.
- **Text on several lines**: no word is left alone on the last line, in browsers with `text-wrap: pretty`.
