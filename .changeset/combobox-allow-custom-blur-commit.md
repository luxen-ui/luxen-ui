---
'luxen-ui': patch
---

`l-combobox` with `allow-custom` now keeps the text the user typed when focus leaves the field (a click elsewhere, or Tab), committing it like Enter does and firing `change`, instead of putting the previous selection back. Typed text that names an option, ignoring case, accents and surrounding spaces, selects that option rather than becoming a custom value; a disabled option's label commits nothing, and no `change` fires when the value stays the same. Reopening the list after a commit or a reverted edit shows every option again instead of a list still filtered by the old text.
