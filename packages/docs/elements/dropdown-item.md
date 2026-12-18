---
description: 'A single entry inside <l-dropdown>: an action, a checkbox or radio item, a destructive or disabled item, or the trigger of a submenu.'
outline: deep
---

# Dropdown item <Badge type="tip">&lt;l-dropdown-item&gt;</Badge>

A single entry inside [`<l-dropdown>`](/elements/dropdown).

<ElementSpec element="dropdown-item" />

## API reference

### Importing

::: code-group

```js [JS]
import 'luxen-ui/dropdown-item';
```

:::

### Attributes & Properties

An item is an action by default. Set `type` to make it a [checkbox](/elements/dropdown#checkbox-items) or a [radio](/elements/dropdown#radio-items) item, and `variant="destructive"` for a [destructive action](/elements/dropdown#destructive-items).

<ApiTable element="dropdown-item" section="properties" />

### Methods

`<l-dropdown>` opens and closes the submenus itself, with the keyboard and the pointer: leave `openSubmenu()`, `closeSubmenu()` and `submenu-open` to it.

<ApiTable element="dropdown-item" section="methods" />

### Slots

Nest items in the `submenu` slot to open a [submenu](/elements/dropdown#submenus).

<ApiTable element="dropdown-item" section="slots" />

### CSS parts

<ApiTable element="dropdown-item" section="cssParts" />

### CSS custom properties

<ApiTable element="dropdown-item" section="cssProperties" />
