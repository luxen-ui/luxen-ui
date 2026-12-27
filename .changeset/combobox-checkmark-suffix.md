---
'luxen-ui': patch
---

`l-combobox`: the checkmark sits on the same line as the option's suffix

In an option with a `.l-select-item-suffix` (a badge, a count, a price), the checkmark of the chosen option was centred on the whole row, below the suffix when the option also has a description. It now sits on the title's line, like the suffix. Options with no suffix don't change.
