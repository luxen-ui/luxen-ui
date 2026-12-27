---
'luxen-ui': minor
---

Add a border color for each status: `--l-color-border-info`, `--l-color-border-success`, `--l-color-border-warning` and `--l-color-border-danger`

They match the status text and fill colors, in light and dark mode, to draw the edge of a callout, a badge or a card. The Tailwind preset has the utilities: `border-info`, `border-success`, `border-warning` and `border-danger`.

`<l-alert>` now draws its edge with them, a little stronger than before. A theme that changes `--l-color-text-info` and the other status texts sets the matching border too: the edge of the alert no longer follows its text color.
