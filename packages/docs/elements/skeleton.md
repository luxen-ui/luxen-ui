---
description: 'Shows where content will appear while it loads, as a block, a line of text or a circle. A lightweight custom element for any framework or plain HTML.'
outline: deep
---

<script setup>
import skeletonShapes from '../.vitepress/examples/skeleton/SkeletonShapes.html?raw'
import skeletonSize from '../.vitepress/examples/skeleton/SkeletonSize.html?raw'
import skeletonContent from '../.vitepress/examples/skeleton/SkeletonContent.html?raw'
import skeletonAnimations from '../.vitepress/examples/skeleton/SkeletonAnimations.html?raw'
import skeletonColors from '../.vitepress/examples/skeleton/SkeletonColors.html?raw'
import skeletonCard from '../.vitepress/examples/skeleton/SkeletonCardExample.html?raw'
</script>

# Skeleton <Badge type="tip">&lt;l-skeleton&gt;</Badge>

Shows where content will appear while it loads.

<ElementSpec element="skeleton" />

## Options

### Shapes

A skeleton is a block. Set `shape` to `text` for a bar that takes the height of one line of text, or to `circle` for an avatar.

<ComponentWrapper :html="skeletonShapes" />

::: details Code
::: code-group
<<< @/.vitepress/examples/skeleton/SkeletonShapes.html [HTML]
:::

### Size

Set `--width` and `--height` to a length (`12rem`): one is enough for a circle, and a line of text follows the `font-size`. A skeleton fills its container by default, so give it a width where the container sizes to its content, such as an `auto` grid column.

<ComponentWrapper :html="skeletonSize" />

::: details Code
::: code-group
<<< @/.vitepress/examples/skeleton/SkeletonSize.html [HTML]
:::

### Size of its content

Put an element in the skeleton to give it that element's size. The element is hidden.

<ComponentWrapper :html="skeletonContent" />

::: details Code
::: code-group
<<< @/.vitepress/examples/skeleton/SkeletonContent.html [HTML]
:::

### Animations

Set `animation` to `pulse` (default), `wave`, or `none` for a still skeleton.

<ComponentWrapper :html="skeletonAnimations" />

::: details Code
::: code-group
<<< @/.vitepress/examples/skeleton/SkeletonAnimations.html [HTML]
:::

### Colored surface

On a tinted background, set the design tokens `--l-color-bg-loading` and, for the wave, `--l-color-bg-loading-shimmer` on the container.

<ComponentWrapper :html="skeletonColors" />

::: details Code
::: code-group
<<< @/.vitepress/examples/skeleton/SkeletonColors.html [HTML]
:::

## Examples

### Profile

Give the skeletons the size of what they stand for, so that nothing moves when the content arrives.

<ComponentWrapper :html="skeletonCard" />

::: details Code
::: code-group
<<< @/.vitepress/examples/skeleton/SkeletonCardExample.html [HTML]
:::

## Accessibility

### Criteria

<AccessibilityTable :data="[
  { Check: 'Placeholder content hidden', Description: 'Text and elements placed inside a skeleton are hidden with `visibility: hidden`, which also takes them out of the accessibility tree and of the Tab order', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 10.8](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#10.8)' },
  { Check: 'No flashing', Description: 'The pulse fades once every 1.5s and the wave sweeps once every 2s, far under three flashes a second', WCAG: '[WCAG 2.3.1](https://www.w3.org/WAI/WCAG22/Understanding/three-flashes-or-below-threshold), [RGAA 13.7](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#13.7)' },
  { Check: 'Reduced motion respected', Description: 'Both animations stop under `prefers-reduced-motion`; the placeholder stays, still', WCAG: '[WCAG 2.3.3](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions)' },
  { Check: 'Placeholder visible in forced colors', Description: 'The shape is painted with the system color `GrayText`, where the browser would erase its background' },
]" :rules="[
  { Check: 'Announce that content is loading', Description: 'Write what is loading in a `role=&quot;status&quot;` element that is already on the page; add `.l-visually-hidden` to it if the skeletons say enough to sighted users', Note: 'A screen reader user gets nothing from a skeleton', WCAG: '[WCAG 4.1.3](https://www.w3.org/WAI/WCAG22/Understanding/status-messages), [RGAA 7.5](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.5)', Code: 'status' },
  { Check: 'Announce that the content is there', Description: 'Change the text of the same element, to “Profile loaded” or to the error message', WCAG: '[WCAG 4.1.3](https://www.w3.org/WAI/WCAG22/Understanding/status-messages), [RGAA 7.5](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.5)' },
  { Check: 'Mark the loading region busy', Description: 'Set `aria-busy=&quot;true&quot;` on the container while content loads, and remove it when done', Note: 'Keep the `role=&quot;status&quot;` message outside it: a screen reader may hold back what changes in a busy region' },
  { Check: 'Don’t let a long load pulse', Description: 'Set `animation=&quot;none&quot;` when loading can last more than five seconds while the rest of the page is usable, and always replace the skeletons, with the content or an error message', Note: 'Beyond five seconds, moving content next to other content needs a way to stop it', WCAG: '[WCAG 2.2.2](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide), [RGAA 13.8](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#13.8)' },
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

### Slots

<ApiTable element="skeleton" section="slots" />

### CSS custom properties

<ApiTable element="skeleton" section="cssProperties" />
