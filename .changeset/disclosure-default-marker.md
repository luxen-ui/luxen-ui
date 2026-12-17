---
'luxen-ui': minor
---

`.l-disclosure` shows its arrow marker by default

A disclosure without `data-marker` used to have no marker at all: the browser's own triangle is hidden, so nothing showed that the summary opens. The arrow is now the default, and `data-marker="arrow"` can be dropped. A disclosure nested in the panel of another one now keeps its own marker, turn and placement. To keep a disclosure without a marker, add `data-marker="none"`. A disclosure that draws its own `summary::after` now gets the arrow's mask, fill, size and turn on it: override them in your rule.
