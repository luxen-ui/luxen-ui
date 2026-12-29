---
'luxen-ui': minor
---

**Breaking:** `l-tooltip`: a new shape in one piece with its arrow, a smoother animation

The edge of the bubble now curves down into a small round tip, the corners are a little softer, and the shadow is lighter. Where there is little room, near the edge of the page or beside a single line of text, the corner runs straight into the arrow. The outline is one CSS `shape()`: a `border-shape` in Chrome and Edge, a `clip-path` in Firefox and Safari.

The bubble now glides out of its trigger as it fades in. It no longer jumps when the pointer leaves or comes back halfway, the next tooltip of a toolbar takes the place of the first at once, and under reduced motion the fade stays without the movement.

An `l-kbd` in a tooltip is now plain text, paler than the rest, with no box around the keys.

**Breaking changes:**

- `::part(arrow)` is gone: the arrow is no longer an element of its own. Keep using `--arrow-size`, `--background-color` and `--border-color`.
- `--arrow-size` is now how far the arrow points out of the bubble, `6px` by default. It was the side of a rotated square, which pointed out by 4px.
- `--border-radius` is `10px` by default in every browser, and takes a single length with its unit.
- `distance` is `9` by default, was `8`, to make room for the longer arrow.
- `--show-duration` is `180ms` by default, was `150ms`.
- `::part(body)` has no background nor border of its own: set `--background-color` and `--border-color` on the element.
