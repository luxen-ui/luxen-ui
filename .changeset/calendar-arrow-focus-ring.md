---
'luxen-ui': patch
---

`l-calendar`: the focus ring of a month arrow no longer fades at a limit

With `min` or `max`, an arrow with no month left to show keeps the focus, but its focus ring was drawn at 40% opacity. Only the chevron is dimmed now.
