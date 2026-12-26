---
'luxen-ui': minor
---

`.l-switch`: `--radius`, `--thumb-width` and `--thumb-gap` turn the pill into a rectangle

`--radius` rounds the track, and the thumb follows. `--thumb-width` takes a length or a share of the track (`50%`), and `--thumb-gap` sets the space around the thumb. For a longer track, set a plain `width`.

Without them, the switch keeps its pill shape and its round thumb. The thumb is now the `::before` of the input: a page that already styles `.l-switch::before` has to use another element, and one that sets a `display` on the switch has to remove it.
