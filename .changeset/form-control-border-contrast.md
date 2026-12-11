---
'luxen-ui': patch
---

Form controls now meet the WCAG 1.4.11 non-text contrast minimum. The resting border of inputs, textareas, selects, checkboxes and radios was too faint to show where a field is (1.5:1 in light mode, 2.4:1 in dark mode): it now keeps 3:1 against the surface in both modes. The hover border moves one step further so hovering still shows a change, and the placeholder now keeps 4.5:1 in dark mode. Themes that set `--l-form-control-border-color` themselves are unaffected.
