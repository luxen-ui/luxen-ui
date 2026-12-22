---
'luxen-ui': patch
---

`l-toast`, `l-stories-viewer`, `l-sticky-bar`: reduced motion always applies

With `prefers-reduced-motion`, these elements now show and hide at once even when the page sets `--show-duration` or `--hide-duration`, which used to bring the animation back.
