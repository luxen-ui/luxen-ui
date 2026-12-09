---
'luxen-ui': patch
---

`l-combobox` with `allow-custom` now keeps the text the user typed when focus leaves the field (a click elsewhere, or Tab), committing it like Enter does and firing `change`, instead of putting the previous selection back. Typed text that matches an option's label exactly, with Enter or on leaving the field, now selects that option rather than becoming a custom value.
