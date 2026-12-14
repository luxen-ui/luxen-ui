---
'luxen-ui': patch
---

Form controls: the resting border is a touch lighter in light mode and still meets 3:1

`--l-color-border-control` now mixes 41% of gray 500 into gray 400 instead of 50%, so text fields, selects, checkboxes and radios read lighter at rest. 41% is the lightest mix that still clears the 3:1 non-text contrast of WCAG 1.4.11 against a gray 100 background once rendered: 3.3:1 on white and 3:1 on gray 100. The hover border follows. Dark mode is unchanged.
