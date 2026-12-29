---
description: 'A titled set of related commands in an <l-command> menu, named for screen readers and hidden while none of its commands matches the search.'
outline: deep
---

# Command group <Badge type="tip">&lt;l-command-group&gt;</Badge>

A titled set of related commands in an [`<l-command>`](/elements/command) menu. See [Commands and groups](/elements/command#commands-and-groups) for an example.

<ElementSpec element="command-group" />

## API reference

### Importing

::: code-group

```js [JS]
import 'luxen-ui/command';
```

:::

### Attributes & Properties

The `label` is the heading shown above the rows and the group's accessible name.

<ApiTable element="command-group" section="properties" />

### Slots

Put `<l-command-item>` elements in the group, directly: one level of grouping, no group inside a group.

<ApiTable element="command-group" section="slots" />

### CSS parts

<ApiTable element="command-group" section="cssParts" />

### Custom states

<ApiTable element="command-group" section="cssStates" />

### CSS custom properties

<ApiTable element="command-group" section="cssProperties" />
