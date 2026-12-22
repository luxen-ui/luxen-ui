---
description: 'Gathers related items of a dropdown menu under a heading that screen readers announce, and bounds a group of radio items. A custom element for any framework.'
outline: deep
---

# Dropdown group <Badge type="tip">&lt;l-dropdown-group&gt;</Badge>

A titled group of items inside [`<l-dropdown>`](/elements/dropdown) or one of its submenus. See [Groups](/elements/dropdown#groups) for an example.

<ElementSpec element="dropdown-group" />

## API reference

### Importing

::: code-group

```js [JS]
import 'luxen-ui/dropdown-group';
```

:::

### Attributes & Properties

The `label` is the heading shown above the items and the group's accessible name.

<ApiTable element="dropdown-group" section="properties" />

### Slots

Put `<l-dropdown-item>` elements in the group, directly: one level of grouping, no group inside a group. In a submenu, set `slot="submenu"` on the group, not on its items.

<ApiTable element="dropdown-group" section="slots" />

### CSS parts

<ApiTable element="dropdown-group" section="cssParts" />

### CSS custom properties

<ApiTable element="dropdown-group" section="cssProperties" />
