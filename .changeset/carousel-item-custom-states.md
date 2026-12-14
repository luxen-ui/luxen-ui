---
'luxen-ui': minor
---

`l-carousel-item`: new `selected` and `fully-visible` custom states

A page can now style each slide by its place:

- `:state(selected)`: the slide of the selected position, or every slide of a group moved together.
- `:state(fully-visible)`: the whole slide shows in the carousel. Style `l-carousel-item:not(:state(fully-visible))` to dim the slides that peek in at the edges.
