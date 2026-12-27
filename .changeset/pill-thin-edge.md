---
'luxen-ui': minor
---

`l-segmented-control`, `l-tabs`, `l-tab-nav`: thin edge on the selected pill

The selected item stands out better, in light and dark mode. It applies to `<l-segmented-control>`, to `<l-tabs>` and `<l-tab-nav>` with `variant="enclosed"`, and to the tabs in the panel of `<l-period-picker>`.

The outline of the track is lighter on `<l-segmented-control>` and `<l-period-picker>`, the same as on the two others, so the eye goes to the pill first.

The tabs of `<l-period-picker>` now draw a stronger ring around the open tab for people who ask their system for more contrast, as the three others already did.
