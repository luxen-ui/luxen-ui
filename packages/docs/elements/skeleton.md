---
description: 'A placeholder shaped like the content while it loads, in several shapes and animations. A lightweight custom element for any framework or plain HTML.'
outline: deep
---

<script setup>
import skeletonShapes from '../.vitepress/examples/skeleton/SkeletonShapes.html?raw'
import skeletonAnimations from '../.vitepress/examples/skeleton/SkeletonAnimations.html?raw'
import skeletonCard from '../.vitepress/examples/skeleton/SkeletonCardExample.html?raw'
</script>

# Skeleton <Badge type="tip">&lt;l-skeleton&gt;</Badge>

A placeholder shaped like the content while it loads.

<ElementSpec element="skeleton" />

## Options

### Shapes

Set `shape` to `circle`, `rect`, or `text` (default).

<ComponentWrapper :html="skeletonShapes" />

::: details Code
::: code-group
<<< @/.vitepress/examples/skeleton/SkeletonShapes.html [HTML]
:::

### Animations

Set `animation` to `pulse` (default) or `wave`.

<ComponentWrapper :html="skeletonAnimations" />

::: details Code
::: code-group
<<< @/.vitepress/examples/skeleton/SkeletonAnimations.html [HTML]
:::

## Examples

### Card placeholder

<ComponentWrapper :html="skeletonCard" />

::: details Code
::: code-group
<<< @/.vitepress/examples/skeleton/SkeletonCardExample.html [HTML]
:::

## Accessibility

### Criteria

<AccessibilityTable :data="[
  { Check: 'Placeholder content hidden', Description: 'Elements placed inside a skeleton get `visibility: hidden`, which also takes them out of the accessibility tree and of the Tab order', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 10.8](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#10.8)' },
  { Check: 'No flashing', Description: 'The pulse fades once every 1.5s and the wave sweeps once every 2s, far under three flashes a second', WCAG: '[WCAG 2.3.1](https://www.w3.org/WAI/WCAG22/Understanding/three-flashes-or-below-threshold), [RGAA 13.7](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#13.7)' },
  { Check: 'Reduced motion respected', Description: 'Both animations stop under `prefers-reduced-motion`; the placeholder stays, still', WCAG: '[WCAG 2.3.3](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions)' },
]" :rules="[
  { Check: 'Announce that content is loading', Description: 'Write what is loading in a `role=&quot;status&quot;` element; add `.l-visually-hidden` to it if the skeletons say enough to sighted users', Note: 'A skeleton is an empty box: a screen reader user gets nothing from it', WCAG: '[WCAG 4.1.3](https://www.w3.org/WAI/WCAG22/Understanding/status-messages), [RGAA 7.5](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.5)', Code: 'status' },
  { Check: 'Mark the loading region busy', Description: 'Set `aria-busy=&quot;true&quot;` on the container while content loads, and remove it when done' },
  { Check: 'Wrap placeholder text in an element', Description: 'Text put directly inside `<l-skeleton>` stays visible and is read aloud: wrap it in a `<span>`', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 10.8](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#10.8)' },
  { Check: 'Remove skeletons once content is there', Description: 'Replace them with the content, or with an error message if loading fails', Note: 'A placeholder that pulses forever is moving content the user cannot stop', WCAG: '[WCAG 2.2.2](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide), [RGAA 13.8](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#13.8)' },
]">

<template #status>

```html
<p role="status">Loading profile…</p>
<div aria-busy="true">
  <l-skeleton shape="circle"></l-skeleton>
  <l-skeleton shape="text"></l-skeleton>
</div>
```

</template>

</AccessibilityTable>

## API reference

### Importing

::: code-group

```js [JS]
import 'luxen-ui/skeleton';
```

```css [CSS]
@import 'luxen-ui/css/skeleton';
```

:::

### Attributes & Properties

<ApiTable element="skeleton" section="attributes" />

### CSS custom properties

<ApiTable element="skeleton" section="cssProperties" />
