---
'luxen-ui': minor
---

Add `<l-tree-select>`, a form field to pick one item in a tree

Put an `<l-tree>` inside, with the new `value` attribute on each `<l-tree-item>` that can be picked: one without it only opens and closes. The field shows the picked item and the branches around it, submits its value with the form, and takes the names you know from `<l-select>`: `placeholder`, `label`, `size`, `searchable`, `with-clear`, `required`. With `selection="leaf"` on the tree, only the items without children can be picked.
