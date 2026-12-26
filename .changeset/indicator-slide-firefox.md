---
'luxen-ui': patch
---

`l-tabs`, `l-tab-nav`, `l-segmented-control`: the indicator slides in Firefox

Firefox does not animate CSS anchor positioning yet, so the underline or the pill jumped from one item to the next. It now slides as in Chrome and Safari, with the same duration, and still moves at once under reduced motion.
