---
description: 'Keeps content in view while the page scrolls, such as the buy button of a mobile product page. A custom element for any framework or plain HTML.'
outline: deep
---

<script setup>
import stickyBarRoot from '../.vitepress/examples/sticky-bar/StickyBarRoot.html?raw'
import { data as platformFeatures } from '../.vitepress/components/platform.data.js'

const builtOn = platformFeatures
  .flatMap((group) => group.features)
  .filter((feature) => feature.id === 'popover')
</script>

# Sticky Bar <Badge type="tip">&lt;l-sticky-bar&gt;</Badge>

Keeps content in view while the page scrolls, such as the buy button of a product page.

<ElementSpec
  element="sticky-bar"
  :built-on="builtOn"
/>

## Options

### Tracked element

Set `for` to the id of an element: the bar shows while that element is out of view. Scroll the page below: the bar gives way to the button it repeats.

<ComponentWrapper>
  <iframe
    class="mx-auto h-[600px] w-[340px] max-w-full rounded-3xl border-8 border-gray-800"
    src="/previews/sticky-bar-mobile-bottom.html"
    title="Travel page with a bar at the bottom"
    loading="lazy"
  ></iframe>
</ComponentWrapper>

::: details Code
::: code-group
<<< @/.vitepress/examples/sticky-bar/StickyBarBasic.html [HTML]
:::

### Placement

Set `placement` to the edge of the screen, `bottom` (default) or `top`. Under a sticky header, set `--offset` to the height of the header, a length such as `3rem`.

<ComponentWrapper>
  <iframe
    class="mx-auto h-[600px] w-[340px] max-w-full rounded-3xl border-8 border-gray-800"
    src="/previews/sticky-bar-mobile-top.html"
    title="Travel page with a bar under its header"
    loading="lazy"
  ></iframe>
</ComponentWrapper>

::: details Code
::: code-group
<<< @/.vitepress/examples/sticky-bar/StickyBarPlacement.html [HTML]
:::

Two bars on the same edge cover each other, and so do a bar and a [toast](./toast): place them on opposite edges.

### Permanent

Leave `for` out: the bar stays in view until a button with `popovertarget` closes it.

<ComponentWrapper>
  <iframe
    class="mx-auto h-[600px] w-[340px] max-w-full rounded-3xl border-8 border-gray-800"
    src="/previews/sticky-bar-mobile-permanent.html"
    title="Travel page with a cookie notice"
    loading="lazy"
  ></iframe>
</ComponentWrapper>

::: details Code
::: code-group
<<< @/.vitepress/examples/sticky-bar/StickyBarPermanent.html [HTML]
:::

### Scroll container

Set `root` to the id of a scrolling element that holds the bar: the bar sits at the edge of that element, not of the screen.

<ComponentWrapper :html="stickyBarRoot" />

::: details Code
::: code-group
<<< @/.vitepress/examples/sticky-bar/StickyBarRoot.html [HTML]
:::

## Accessibility

### Criteria

The element only positions its content at the edge of the screen. It handles no key of its own.

<AccessibilityTable :data="[
  { Check: 'Slotted content keeps its roles', Description: 'The browser exposes the bar as a group, like any popover: a `<button>` in it stays a button, a `<form>` a form' },
  { Check: 'Hidden bar skipped by Tab', Description: 'While the bar is hidden it is not rendered: its controls leave the `Tab` order and the accessibility tree', WCAG: '[WCAG 2.4.3](https://www.w3.org/WAI/WCAG22/Understanding/focus-order), [RGAA 12.8](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#12.8)' },
  { Check: 'Controls reached in page order', Description: '`Tab` reaches a revealed bar where `<l-sticky-bar>` sits in the markup, whatever edge it is drawn on', WCAG: '[WCAG 2.4.3](https://www.w3.org/WAI/WCAG22/Understanding/focus-order), [RGAA 12.8](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#12.8)' },
  { Check: 'Keyboard focus kept in the bar', Description: 'A bar that holds the keyboard focus stays until the focus leaves it, even when the tracked element is back in view', WCAG: '[WCAG 2.4.3](https://www.w3.org/WAI/WCAG22/Understanding/focus-order), [RGAA 12.8](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#12.8)' },
  { Check: 'Room left for the page at 400% zoom', Description: 'On a screen up to 320 CSS pixels tall, the bar takes half of the height at most, and scrolls when its content is taller', WCAG: '[WCAG 1.4.10](https://www.w3.org/WAI/WCAG22/Understanding/reflow), [RGAA 10.11](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#10.11)' },
  { Check: 'Reduced motion respected', Description: 'Under `prefers-reduced-motion: reduce`, the bar appears and leaves at once, whatever durations the page sets', WCAG: '[WCAG 2.3.3](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions)' },
]" :rules="[
  { Check: 'Keep focused content clear of the bar', Description: 'Reserve the height of the bar with `scroll-padding-bottom` on `<html>`, or `scroll-padding-top` for a top bar', Note: 'The bar floats above the page: without it, a link that takes focus at the edge of the screen can sit entirely under the bar', WCAG: '[WCAG 2.4.11](https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum)', Details: 'obscured', Code: 'padding' },
  { Check: 'Leave room at the end of the page', Description: 'Give `<body>` a `padding-bottom` of the height of the bar', Note: 'Without it, the last lines of the page stay under the bar' },
  { Check: 'Name a bar that stands on its own', Description: 'Set `role=&quot;region&quot;` and `aria-label` on the `<l-sticky-bar>` of a consent banner', Note: 'Screen reader users then find it in the list of landmarks; a bar that repeats a button of the page needs no name' },
  { Check: 'Place the bar where it should be read', Description: 'Write `<l-sticky-bar>` right after the element it tracks, or first in `<body>` for a consent banner', Note: '`Tab` and a screen reader follow the order of the markup, not the edge the bar is drawn on', WCAG: '[WCAG 2.4.3](https://www.w3.org/WAI/WCAG22/Understanding/focus-order), [RGAA 12.8](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#12.8)' },
  { Check: 'Keep the bar short', Description: 'One line of text and one or two actions', Note: 'At 400% zoom the screen is 256 CSS pixels tall: a tall bar takes half of it, and its buttons may need a scroll to be reached', WCAG: '[WCAG 1.4.10](https://www.w3.org/WAI/WCAG22/Understanding/reflow), [RGAA 10.11](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#10.11)', Details: 'zoom' },
  { Check: 'Check your content’s contrast', Description: 'Set the background and the text color of the bar’s content yourself', Note: 'The bar is transparent and brings no color of its own', WCAG: '[WCAG 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum), [RGAA 3.2](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.2)' },
  { Check: 'Name the bar’s action like the one it repeats', Description: 'Give the button in the bar the same words as the in-page button it stands for', Note: 'Two buttons that do the same thing under two names read as two different actions', WCAG: '[WCAG 3.2.4](https://www.w3.org/WAI/WCAG22/Understanding/consistent-identification)' },
]">

<template #obscured>

[WCAG 2.4.11](https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum#intent) names sticky footers and headers among the content that typically hides a focused element, and a footer that hides it entirely is [failure F110](https://www.w3.org/WAI/WCAG22/Techniques/failures/F110).

`scroll-padding` is the fix the W3C documents as [technique C43](https://www.w3.org/WAI/WCAG22/Techniques/css/C43): when the browser scrolls a focused element into view, it stops short of the reserved space.

</template>

<template #zoom>

A 1280 × 1024 window zoomed to 400% is 320 × 256 CSS pixels, the size [WCAG 1.4.10](https://www.w3.org/WAI/WCAG22/Understanding/reflow) refers to. Its explanation warns that sticky content “can make reading content difficult if not impossible” at that size, and suggests letting it scroll with the page on small viewports.

</template>

<template #padding>

```css
html {
  scroll-padding-bottom: 4.5rem;
}
```

</template>

</AccessibilityTable>

## API reference

### Importing

::: code-group

```js [JS]
import 'luxen-ui/sticky-bar';
```

:::

### Attributes & Properties

<ApiTable element="sticky-bar" section="properties" />

### Events

<ApiTable element="sticky-bar" section="events" />

### Slots

<ApiTable element="sticky-bar" section="slots" />

### CSS custom properties

<ApiTable element="sticky-bar" section="cssProperties" />

The bar is a native popover, painted above the page whatever its `z-index`. Style it while it is shown with `l-sticky-bar:popover-open`.
