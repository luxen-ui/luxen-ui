---
'luxen-ui': patch
---

`l-skeleton`: the hidden wave no longer keeps running in Safari under reduced motion

With `animation="wave"` and reduced motion, the sheen was hidden but its animation kept running in the background in WebKit. It now stops, as in the other browsers.
