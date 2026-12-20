---
'luxen-ui': patch
---

`l-dropdown`, `l-popover`, `l-tooltip`: smoother open and close animation

The animation now eases out instead of moving at a constant speed, and the panel grows from the point it is anchored to (the pointer for a context menu, the trigger otherwise) instead of from its center. This applies to the dropdown's submenus too. Closing is quicker: `--hide-duration` now defaults to `100ms` instead of `150ms`.
