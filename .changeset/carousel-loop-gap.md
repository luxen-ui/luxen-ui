---
'luxen-ui': patch
---

`l-carousel`: a looping carousel keeps `--slide-gap` between its last slide and its first

The gap shows at the seam for slides of any element, whatever the value of `--slide-gap`, also when a breakpoint turns the loop on or the page sets `loop` after the carousel is set up. Carousels without a loop are laid out as before.
