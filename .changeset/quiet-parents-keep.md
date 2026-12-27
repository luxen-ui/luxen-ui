---
'luxen-ui': patch
---

Elements no longer take the CSS custom properties of the element around them

An `l-skeleton` or an `l-number-input` in an `l-dialog` took the `--width` of the dialog, an `l-tag` in a button took its colors and its height, and an `l-segmented-control` in `l-tabs` took their `--indicator-color`. Each element now keeps its own defaults.

This covers `l-calendar`, `l-dropdown-item`, `l-number-input`, `l-period-picker`, `l-segmented-control`, `l-skeleton`, `l-tab-nav`, `l-tabs`, `l-tag` and `l-tooltip`.

To change one of these properties, set it on the element itself: a value set on a parent no longer reaches it. The `--*-selected` properties of `l-tag` are the exception: set them on a parent to color a group of tags.
