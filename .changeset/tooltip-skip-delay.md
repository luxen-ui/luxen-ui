---
'luxen-ui': minor
---

`<l-tooltip>`: only the first tooltip of a toolbar waits for its `show-delay`

Once a tooltip with a `show-delay` has shown on hover, the next one that has a `show-delay` shows at once. The delay applies again 300 ms after the last one hides, or as soon as `Escape` dismisses it. This works across the whole page, with nothing to add. A tooltip without a `show-delay` does not shorten the wait of the next one.
