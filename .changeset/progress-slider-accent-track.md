---
'luxen-ui': patch
---

`l-progress` and `l-slider`: the bar follows the form accent, with a track tinted to match

`.l-progress` now reads `--l-form-control-activated-color` for its indicator instead of a hardcoded blue, so a themed accent recolors it like checkboxes, radios, switches and sliders. On both elements the default `--track-color` is the indicator at 20% opacity: setting `--indicator-color` alone recolors the track to match. `l-slider`'s track was a neutral grey before.
