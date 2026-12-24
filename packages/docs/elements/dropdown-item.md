---
description: 'An action or an option of a dropdown menu: a command, a checkbox or radio item, a destructive action, or a submenu. A custom element for any framework.'
outline: deep
---

# Dropdown item <Badge type="tip">&lt;l-dropdown-item&gt;</Badge>

An action or an option of a [dropdown](/elements/dropdown) menu.

<ElementSpec element="dropdown-item" />

## API reference

### Importing

::: code-group

```js [JS]
import 'luxen-ui/dropdown-item';
```

:::

### Attributes & Properties

An item is an action by default. Set `href` to make it a [link](/elements/dropdown#links), `type` to make it a [checkbox](/elements/dropdown#checkbox-items) or a [radio](/elements/dropdown#radio-items) item, and `variant="destructive"` for a [destructive action](/elements/dropdown#destructive-items). `<l-dropdown>` sets `submenu-open` itself: read it, don’t set it.

<ApiTable element="dropdown-item" section="properties" />

### Methods

<ApiTable element="dropdown-item" section="methods" />

### Events

Listen on the item, or on the dropdown to hear [every selection](/elements/dropdown#selection).

<ApiTable element="dropdown-item" section="events" />

### Slots

Nest items in the `submenu` slot to open a [submenu](/elements/dropdown#submenus).

<ApiTable element="dropdown-item" section="slots" />

### CSS parts

<ApiTable element="dropdown-item" section="cssParts" />

### CSS custom properties

<ApiTable element="dropdown-item" section="cssProperties" />
