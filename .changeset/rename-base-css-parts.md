---
'luxen-ui': minor
---

**Breaking:** the `base` CSS part of ten elements is renamed after what it styles

The generic `base` part gets a specific name in each element:

| Element                 | Before         | After                       |
| ----------------------- | -------------- | --------------------------- |
| `<l-avatar>`            | `::part(base)` | `::part(avatar)`            |
| `<l-color-scheme-icon>` | `::part(base)` | `::part(color-scheme-icon)` |
| `<l-combobox>`          | `::part(base)` | `::part(combobox)`          |
| `<l-qr-code>`           | `::part(base)` | `::part(qr-code)`           |
| `<l-select>`            | `::part(base)` | `::part(select)`            |
| `<l-slider>`            | `::part(base)` | `::part(slider)`            |
| `<l-spinner>`           | `::part(base)` | `::part(spinner)`           |
| `<l-tag>`               | `::part(base)` | `::part(tag)`               |
| `<l-tree>`              | `::part(base)` | `::part(tree)`              |
| `<l-tree-item>`         | `::part(base)` | `::part(row)`               |

**Migration.** Replace each `::part(base)` selector with the new name. The old name is not kept as an alias, so a rule left on `::part(base)` no longer matches anything.
