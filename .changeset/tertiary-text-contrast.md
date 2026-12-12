---
'luxen-ui': patch
---

`--l-color-text-tertiary` now reaches 4.5:1 contrast in dark mode

Low-emphasis text now meets the WCAG 1.4.3 contrast minimum in dark mode. `--l-color-text-tertiary` measured 3.7:1 on the page and 3.0:1 in menus and popovers; it now keeps 4.5:1 on both (5.9:1 and 4.9:1). This lifts dropdown group labels, option suffixes, the "no results" message of `l-select` and `l-combobox`, divider labels and the current breadcrumb. In dark mode the tertiary text is now only a shade below the secondary text. Light mode is unchanged.
