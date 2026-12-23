---
'luxen-ui': minor
---

**Breaking:** `l-badge`: same look in any container, readable `accent` colors, round one-digit counts

**Breaking**

- A badge no longer takes `--text-color`, `--background-color`, `--border-color` and `--border-radius` from its container. A `pill` badge stayed square in an `l-alert`, and a badge in a button lost its colors. If you set these properties on a wrapper to theme the badges inside, set them on the badges: `.wrapper l-badge { --text-color: … }`. Badges in the options of an `l-select` or `l-combobox` still take the three colors you set on the field. In a button, an `outlined` badge takes the color of the label, as before, so it stays readable on a primary button.

**Colors**

- `appearance="accent"` reaches 4.5:1 with `success` and `warning` in light mode and with `info` in dark mode. The tokens `--l-color-bg-fill-success-strong`, `--l-color-bg-fill-warning-strong` (light) and `--l-color-bg-fill-info-strong` (dark) are one step darker, also where you use them yourself.
- The `success` label is slightly darker in `filled` and `filled-outlined`.

**Sizes**

- `size="sm"` is 20px tall. It was 22px, the same as the default size.
- A badge is at least as wide as it is tall, so a one-digit `pill` is a circle at `size="sm"` and at the default size.
- An inline `<svg>` with no `width` and `height` takes the size of the text, and a long label no longer squeezes an icon.
- On a page with no `box-sizing` reset, a badge was 10px too tall.

**Fixes**

- Replacing the text of a badge from a script, then changing one of its attributes, no longer throws. Vue no longer reports a hydration mismatch.
- `hidden` hides the badge on a page with no CSS reset.
- A printed badge keeps its fill. `appearance="accent"` came out as pale gray text with no edge.
