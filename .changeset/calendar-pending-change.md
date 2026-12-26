---
'luxen-ui': minor
---

`l-calendar`: `pending-change` tells the page that a range is half picked

With `selection="range"`, the first click said nothing to the page. The new `pending-change` event fires then, with the day in `event.start`, so you can write "now pick the end date" next to the calendar or load the data of that day. It fires again with an empty `start` when <kbd>Escape</kbd> drops the range. The second click still fires `change` and `select` only.
