---
'luxen-ui': patch
---

`l-popover`, `l-tooltip`: no hide animation runs when the element mounts closed

`open` reads as changed on the first update, so a panel that was never opened went through the close path. It left a forwards-filled hide animation that held the panel at opacity 0, even when CSS later drew it in flow through `::part(body)`. Only real open and close transitions run the animation now.
