---
outline: deep
---

# Dropdown item <Badge type="tip">&lt;l-dropdown-item&gt;</Badge>

A single entry inside [`<l-dropdown>`](/elements/dropdown). See [Dropdown](/elements/dropdown) for examples, and [Dropdown › Accessibility](/elements/dropdown#accessibility) for the criteria and the keyboard interactions: an item is never used on its own, so they are stated once, for the dropdown and its items together.

An item is an action by default. Set `type` to make it a [checkbox](/elements/dropdown#checkbox-items) or a [radio](/elements/dropdown#radio-items) item, `variant="destructive"` for a [destructive action](/elements/dropdown#destructive-items), and nest items in its `submenu` slot to open a [submenu](/elements/dropdown#submenus).

`<l-dropdown>` opens and closes the submenus itself, with the keyboard and the pointer: leave `openSubmenu()`, `closeSubmenu()` and `submenu-open` to it.

<ElementSpec element="dropdown-item" />

## API reference

### Importing

::: code-group

```js [JS]
import 'luxen-ui/dropdown-item';
```

:::

### Attributes & Properties

<ApiTable element="dropdown-item" section="properties" />

### Methods

<ApiTable element="dropdown-item" section="methods" />

### Slots

<ApiTable element="dropdown-item" section="slots" />

### CSS parts

<ApiTable element="dropdown-item" section="cssParts" />

### CSS custom properties

<ApiTable element="dropdown-item" section="cssProperties" />
