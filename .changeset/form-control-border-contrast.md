---
'luxen-ui': patch
---

Form control borders now reach 3:1 contrast in light and dark mode

Form controls now meet the WCAG 1.4.11 non-text contrast minimum. The resting border of inputs, textareas, selects, checkboxes, radios and `l-prose-editor` was too faint to show where a field is (1.5:1 in light mode, 2.4:1 in dark mode): it now keeps 3:1 against the surface in both modes. The placeholder now keeps 4.5:1 in dark mode too.

Two semantic tokens carry these colors: `--l-color-border-control` for the field border and `--l-color-text-placeholder` for placeholder text. `--l-color-border` and `--l-color-text-tertiary` no longer reach form controls, so a theme that re-colored them to restyle its fields should set the new tokens instead. The hover border is now derived from `--l-color-border-control` and follows it.
