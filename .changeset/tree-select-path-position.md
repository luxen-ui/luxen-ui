---
'luxen-ui': minor
---

`l-tree-select`: show the path before the picked item with `path-position="start"`

`<l-tree-select path-position="start">` reads from the root down, as in a breadcrumb: "Lyon office › Main building › Second floor". The branches take the size of the item, which stands out by its weight. The default, `end`, does not change.

- **Separator**: a thin chevron, or what `--separator` holds: a text such as `'/'`, or a `url()` image. `--separator-color` sets the color of the chevron or of the text.
- **New part**: `::part(label)` styles the picked item alone. `::part(value)` still holds the item and its path.
- **Narrow field**: whole branches go first, the farthest one before the others ("… › Second floor"), and the label shortens last.
- **Whole path**: when part of it is cut, a tooltip gives it, with both values of `path-position`. Screen readers always get it whole, in the order of the screen.
- **Taller rows**: the rows of the panel are 36px tall instead of 28px, as in the other lists. `--row-height` on the `<l-tree>` sets another height; a tree on its own does not change.
