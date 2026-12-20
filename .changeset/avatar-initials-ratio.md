---
'luxen-ui': patch
---

`<l-avatar>`: balanced initials at every size, and sizes in rem

The initials take 0.4 of the box at every `size`: `xs` and `sm` used fixed sizes and looked cramped, with two wide letters such as "WW" running past the edge at `xs`. With `--appearance: circle` they shrink by a tenth, since the circle is narrower than the square at the height of the capitals. They never go below 0.6875rem (11px at `xs`, square and circle), and never above 0.48 of the box. A custom `--size` still scales them.

The `size` steps and the corner badge are now in rem (`xs` 1.5rem … `xl` 3.5rem, the same 24 to 56px at the default text size), so the avatar grows with the text size the user sets, not only with the browser zoom.
