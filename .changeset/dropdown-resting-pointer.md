---
'luxen-ui': patch
---

`l-dropdown`: a pointer at rest no longer takes focus from the keyboard

A menu opened or scrolled from the keyboard under a pointer that does not move keeps focus on its current item. Focus used to jump to the row under the pointer after 100ms, so Enter could run the wrong item. A row is hovered as soon as the pointer moves.
