---
'luxen-ui': patch
---

`l-carousel`: default dot, arrow and button colors follow the theme and dark mode

The defaults were fixed light-theme colors: in dark mode the current dot vanished against the page and the buttons stayed white. They now read the design tokens: `--dot-color` from `--l-color-text-tertiary`, `--dot-color-active` from `--l-color-text-primary`, `--button-arrow-color` from `--l-color-text-secondary`, `--button-border-color` and the scrollbar from `--l-color-border`, `--button-bg` from `--l-color-surface` at 80%, and the hover shadow from `--l-shadow-md`.

`--button-color` is removed: the buttons hold only the arrow, which takes `--button-arrow-color`, so it painted nothing.
