---
'luxen-ui': minor
---

`l-dialog`, `l-alert-dialog`: the panel zooms in as it fades, and closes in 150ms

The panel now grows from `96%` to full size as it fades in, and shrinks back as it fades out. Before, the panel and the backdrop faded together on the same curve and read as one flat fade. Now the panel stands out as its own surface above the backdrop.

Closing is shorter than opening: `--hide-duration` defaults to `150ms` instead of `200ms`, since the reader has already decided to close. `l-drawer` keeps its slide with no zoom and still closes in `200ms`. `prefers-reduced-motion` still turns every transition off.
