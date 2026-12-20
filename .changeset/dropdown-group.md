---
'luxen-ui': minor
---

**Breaking:** `l-dropdown`: named item groups, `<l-dropdown-group>` replaces `<l-dropdown-label>`

Wrap items in `<l-dropdown-group label="Sort by">` to show them under a heading. The group is a `role="group"` named after its `label`, so a screen reader announces "Sort by" once, when focus enters the group, instead of reading a caption as the description of every item. The arrow keys, Home, End and typeahead go through the groups as one list, groups work in submenus too (`<l-dropdown-group slot="submenu">`), and the `type="radio"` items of a group form one radio group of their own. Style the heading with the `label` part or `--label-color`.

**Breaking:** `<l-dropdown-label>` and `luxen-ui/dropdown-label` are removed. Wrap the items a label captioned in an `<l-dropdown-group>` that carries its text as `label`, and import `luxen-ui/dropdown-group`:

```html
<!-- Before -->
<l-dropdown-label>Sort by</l-dropdown-label>
<l-dropdown-item type="radio">Name</l-dropdown-item>
<l-dropdown-item type="radio">Size</l-dropdown-item>

<!-- After -->
<l-dropdown-group label="Sort by">
  <l-dropdown-item type="radio">Name</l-dropdown-item>
  <l-dropdown-item type="radio">Size</l-dropdown-item>
</l-dropdown-group>
```
