---
'luxen-ui': minor
---

`luxen-ui/events` exports every element event class, not just the overlay ones

`luxen-ui/events` now exports every element event class, not only the overlay lifecycle ones: `SelectionChangeEvent`, `TabsChangeEvent`, `DropdownSelectEvent`, `EditorChangeEvent`, the data-table events and the rest. One import path covers the whole event surface, for types and for `instanceof`, and importing it does not load or define any element. The per-element imports (`luxen-ui/tree`, `luxen-ui/tabs`…) keep exporting the same classes.
