---
'luxen-ui': minor
---

`l-badge`, `l-avatar`, `l-tooltip`, `l-stories`: softer corners, drawn as squircles

In a browser with `corner-shape` (Chrome 139, Safari 27.3), square avatars, tooltips and the `squared`, `portrait` and `landscape` stories take a squircle corner, and the badge a rounder one. Other browsers keep the plain corners they had. Circles and pills do not change.

The default `--border-radius` goes with it there: `0.625rem` on `l-badge`, `8px` on `l-tooltip`, `1.5rem` or `2rem` on `l-stories`. If you set `--border-radius` yourself on a tooltip or on these stories, the corner now looks a little squarer at the same value: about 1.85 times the radius gives the former roundness.
