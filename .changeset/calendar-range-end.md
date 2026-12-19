---
'luxen-ui': minor
---

`l-calendar`: `range-end` sets one end of a range with each click

With `selection="range"`, set `range-end` to `start` or `end`: a click sets that end and keeps the other, instead of starting a new range with two clicks. A click past the other end selects that day alone. Hovering previews the range the click would give, and the live region asks for the start or the end date. Empty, the default, keeps the two clicks.
