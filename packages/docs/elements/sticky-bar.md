---
outline: deep
---

<script setup>
import stickyBarBasic from '../.vitepress/examples/sticky-bar/StickyBarBasic.html?raw'
</script>

<style scoped>
.phone-deck {
  display: flex;
  flex-wrap: wrap;
  gap: 24px;
  justify-content: center;
  padding: 24px 0;
}
.phone {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}
.phone .label {
  font-family: ui-monospace, SFMono-Regular, 'SF Mono', Menlo, monospace;
  font-size: 11px;
  font-weight: 500;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--vp-c-text-2);
}
.phone iframe {
  width: 340px;
  height: 640px;
  border: 10px solid #18181b;
  border-radius: 40px;
  background: var(--vp-c-bg);
  box-shadow: 0 24px 48px -12px rgb(0 0 0 / 0.25);
}
</style>

# Sticky Bar <Badge type="tip">&lt;l-sticky-bar&gt;</Badge>

A bar docked to the viewport edge, painted in the document's **top layer**.

- **With `for="<id>"`**: the bar tracks that element and reveals when it scrolls out of view, such as an Add to cart button on a mobile product page.
- **Without `for`**: the bar stays visible.

Common use cases: mobile product Add to cart, sticky save action on long forms, post-form newsletter signup, cookie banners, environment indicators, promo announcements.

<ElementSpec element="sticky-bar" />

## Examples

### Mobile product page

The canonical use: an Add to cart CTA stays reachable while the customer scrolls product details. Scroll inside a phone:

1. **At first**, the bar is revealed: the Add to cart button sits below the fold.
2. **Button in view**: the bar hides.
3. **Past the button**: the bar reveals again.

Each iframe is its own document: the bar paints in the iframe's top layer and `IntersectionObserver` resolves against the iframe's viewport, so production behavior is faithfully simulated.

<div class="phone-deck">
  <div class="phone">
    <span class="label">placement="bottom"</span>
    <iframe src="/previews/sticky-bar-mobile-bottom.html" title="Sticky bar — bottom placement"></iframe>
  </div>
  <div class="phone">
    <span class="label">placement="top"</span>
    <iframe src="/previews/sticky-bar-mobile-top.html" title="Sticky bar — top placement"></iframe>
  </div>
</div>

> The top phone uses `style="--offset: var(--header-height)"` to dock under the in-page sticky header — `--header-height` is defined once at `:root` and shared between the header's `height` and the bar's offset, so they stay in sync.

::: details Code
::: code-group
<<< @/.vitepress/examples/sticky-bar/StickyBarBasic.html [HTML]
:::

## Accessibility

### Criteria

The element only positions its content at the edge of the screen. It handles no key of its own.

<AccessibilityTable :data="[
  { Check: 'Slotted content keeps its roles', Description: 'The bar adds no role: a `<button>` stays a button, a `<form>` a form' },
  { Check: 'Hidden bar skipped by Tab', Description: 'While the bar is hidden it is not rendered: its controls leave the `Tab` order and the accessibility tree', WCAG: '[WCAG 2.4.3](https://www.w3.org/WAI/WCAG22/Understanding/focus-order), [RGAA 12.8](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#12.8)' },
  { Check: 'Controls reached in page order', Description: '`Tab` reaches a revealed bar where `<l-sticky-bar>` sits in the markup, whatever edge it is drawn on', WCAG: '[WCAG 2.4.3](https://www.w3.org/WAI/WCAG22/Understanding/focus-order), [RGAA 12.8](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#12.8)' },
  { Check: 'Reduced motion respected', Description: 'The bar appears and leaves without sliding under `prefers-reduced-motion: reduce`', WCAG: '[WCAG 2.3.3](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions)' },
]" :rules="[
  { Check: 'Keep focused content clear of the bar', Description: 'Reserve the height of the bar with `scroll-padding-bottom` on `<html>`, or `scroll-padding-top` for a top bar', Note: 'The bar floats above the page: without it, a link that takes focus at the edge of the screen can sit entirely under the bar', WCAG: '[WCAG 2.4.11](https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum)', Details: 'obscured', Code: 'padding' },
  { Check: 'Place the bar where it should be read', Description: 'Write `<l-sticky-bar>` right after the element it tracks, or first in `<body>` for a consent banner', Note: '`Tab` and a screen reader follow the order of the markup, not the edge the bar is drawn on', WCAG: '[WCAG 2.4.3](https://www.w3.org/WAI/WCAG22/Understanding/focus-order), [RGAA 12.8](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#12.8)' },
  { Check: 'Keep the bar short', Description: 'One line of text and one or two actions', Note: 'At 400% zoom the screen is 256 CSS pixels tall: a tall bar covers most of it and cannot be scrolled away', WCAG: '[WCAG 1.4.10](https://www.w3.org/WAI/WCAG22/Understanding/reflow), [RGAA 10.11](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#10.11)', Details: 'zoom' },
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

> **Top layer.** The bar uses `popover="manual"` internally, so it paints in the document's top layer — `z-index` is not needed and would be ignored. Target `l-sticky-bar:popover-open` to style the revealed state.
