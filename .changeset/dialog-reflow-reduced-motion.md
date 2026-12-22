---
'luxen-ui': patch
---

`l-dialog` family: footer buttons wrap, and reduced motion always applies

This covers `l-dialog`, `l-drawer` and `l-alert-dialog`. Footer buttons that do not fit on one line now wrap. On a 320px wide screen, or at 400% zoom, the first ones could leave the screen, out of reach.

With `prefers-reduced-motion`, the panel and its backdrop open and close at once even when the page sets `--show-duration` or `--hide-duration`, which used to bring the animation back.
