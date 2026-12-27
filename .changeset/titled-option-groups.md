---
'luxen-ui': minor
---

`<l-combobox>`, `<l-select>`: options come in titled groups with `<optgroup>`

Wrap options in `<optgroup label="Recent">`: the list shows the title above them, and screen readers announce the group. Until now the title was lost. A group with no match is hidden while the user types, and a custom `filter` can read the title in `item.group`.

`disabled` on an `<optgroup>` now disables its options, which could be picked before. Style the titles with `::part(group-label)`.
