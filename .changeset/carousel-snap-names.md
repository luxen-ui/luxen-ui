---
'luxen-ui': minor
---

**Breaking:** `l-carousel`: `align` is now `snap-align`, and `start-index` is now `start-snap`

A snap is a position the carousel stops on: one slide, or a group of slides when `slides-to-scroll` is above 1. `snap-align` sets where that position sits in the visible area (`start`, `center` or `end`, the same values as the CSS `scroll-snap-align`), and `start-snap` sets the snap the carousel opens on. `start-index` counted snaps, not slides: with `slides-to-scroll="2"`, `start-index="1"` opened on the third slide, which its name did not say.

Rename the attributes, and the `align` and `startIndex` properties to `snapAlign` and `startSnap`:

```html
<!-- Before -->
<l-carousel
  align="center"
  start-index="2"
>
  <l-carousel-item>…</l-carousel-item>
</l-carousel>

<!-- After -->
<l-carousel
  snap-align="center"
  start-snap="2"
>
  <l-carousel-item>…</l-carousel-item>
</l-carousel>
```

The option names inside `breakpoints` do not change: they are Embla's own (`align`, `startSnap`).
