---
'luxen-ui': minor
---

`.l-button`: the border takes the form-control color, like the field beside it

Buttons kept the lighter `--l-color-border` after fields moved to the stronger `--l-color-border-control`, so a "Show" button next to a text field, or a comparison button next to a select, had a paler edge than the field. A new token, `--l-button-border-color`, follows `--l-form-control-border-color`, as `--l-button-border-radius` and `--l-button-border-width` already follow the field; `--l-button-border-color-hover` darkens it the way a field darkens on hover. Every secondary button reads them: plain buttons, `l-button-group` segments, button-appearance `.l-radio-group` segments and the `l-alert-dialog` cancel action.

Joined groups keep that edge outside and divide their segments with lighter seams, so a group reads as one control rather than a grid; a hovered, pressed or checked segment keeps its full border.

The secondary button border is darker than before. To keep the lighter outline, set `--l-button-border-color: var(--l-color-border)` on `:root`.
